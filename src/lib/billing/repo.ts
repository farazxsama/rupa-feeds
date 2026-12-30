import "server-only";
import { execute, query, transaction, isDbConfigured, DbNotConfiguredError, type RowDataPacket, type Tx } from "../db";
import { ApiError } from "../api";
import type { AppUser } from "../admin/users";
import { defaultProducts } from "@/content/defaults/products";
import {
  MAX_INTEREST,
  MAX_ITEMS,
  RECEIPT_MODES,
  brandPrefix,
  creditLedger,
  formatMoney,
  isBrand,
  isInterestMethod,
  isPaymentMode,
  isValidPhone,
  normalizePhone,
  toPaise,
  type BillingBranch,
  type BillingStats,
  type BrandKey,
  type Customer,
  type InterestMethod,
  type CustomerCredit,
  type CustomerSummary,
  type Sale,
  type SaleInput,
  type SaleItem,
  type SalePayment,
  type SaleRow,
  type SalesPage,
  type SaleTotals,
} from "./shared";

/* ------------------------------------------------------------------ */
/* Scope: counter staff only ever see / touch their own branch.        */
/* ------------------------------------------------------------------ */

function requireDb() {
  if (!isDbConfigured()) throw new DbNotConfiguredError();
}

const TZ = process.env.BILLING_TIMEZONE || "Asia/Kolkata";

/** Today's date at the counter (India time by default), as YYYY-MM-DD. */
export const todayYmd = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function staffBranch(user: AppUser): number {
  if (!user.branchId) throw new ApiError(403, "NO_BRANCH", "Your account isn't linked to a branch. Please ask the super admin to assign one.");
  return user.branchId;
}

/** Branch filter for reads: staff → their branch; super admin → the requested one, or all (null). */
export function readScope(user: AppUser, requested?: unknown): number | null {
  if (user.role === "staff") return staffBranch(user);
  const n = Number(requested);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const notFound = () => new ApiError(404, "NOT_FOUND", "That bill doesn't exist or belongs to another branch.");

function invalid(fields: Record<string, string>): never {
  const count = Object.keys(fields).length;
  throw new ApiError(422, "VALIDATION", count === 1 ? Object.values(fields)[0] : `Please fix the ${count} highlighted fields.`, fields);
}

/* ------------------------------ branches ------------------------------ */

type BranchRow = RowDataPacket & { id: number; title: string; data: string; is_active: number };

export async function listBranches(): Promise<BillingBranch[]> {
  const rows = await query<BranchRow>("SELECT id, title, data, is_active FROM branches ORDER BY sort_order, id");
  return rows.map((r) => {
    let d: { name?: string; address?: string; billAddress?: string; phoneLabel?: string; signature?: string } = {};
    try {
      d = JSON.parse(r.data);
    } catch {
      /* ignore broken JSON — the title is enough */
    }
    return {
      id: r.id,
      name: d.name || r.title || `Branch ${r.id}`,
      address: d.address ?? "",
      billAddress: d.billAddress || d.address || "",
      phone: d.phoneLabel ?? "",
      signature: d.signature ?? "",
      isActive: !!r.is_active,
    };
  });
}

async function assertBranch(id: number) {
  const rows = await query<RowDataPacket>("SELECT id FROM branches WHERE id = ? LIMIT 1", [id]);
  if (!rows.length) throw new ApiError(422, "VALIDATION", "Choose a branch.", { branchId: "That branch no longer exists." });
}

/** Free-text feed names for the item picker: website products + anything sold before. */
export async function billingProducts(): Promise<string[]> {
  const [products, used] = await Promise.all([
    query<RowDataPacket & { title: string }>("SELECT title FROM products WHERE is_active = 1 ORDER BY sort_order, id"),
    query<RowDataPacket & { product_name: string }>(
      "SELECT product_name FROM sale_items WHERE product_id IS NULL GROUP BY product_name ORDER BY COUNT(*) DESC LIMIT 40"
    ),
  ]);
  const names = products.length ? products.map((p) => p.title) : defaultProducts.map((p) => p.name);
  return [...new Set([...names, ...used.map((u) => u.product_name)].map((s) => s.trim()).filter(Boolean))];
}

/* ------------------------------ mapping ------------------------------ */

const n = (v: unknown) => Number(v ?? 0) || 0;
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? String(d) : "");

type SaleDbRow = RowDataPacket & {
  id: number;
  bill_no: string;
  brand: string;
  branch_id: number;
  branch_name: string | null;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  customer_village: string;
  customer_photo: string;
  sale_ymd: string;
  total_bags: number;
  subtotal: string;
  discount: string;
  total: string;
  amount_paid: string;
  initial_paid: string;
  interest_rate: string;
  interest_method: string;
  payment_mode: string;
  payment_ref: string;
  vehicle_no: string;
  notes: string;
  created_by_name: string;
  updated_by_name: string;
  created_at: Date;
  updated_at: Date;
  items_summary?: string | null;
};

const SALE_COLS = `s.id, s.bill_no, s.brand, s.branch_id, b.title AS branch_name, s.customer_id, s.customer_name, s.customer_phone, s.customer_village,
  s.customer_photo, DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS sale_ymd, s.total_bags, s.subtotal, s.discount, s.total, s.amount_paid,
  s.initial_paid, s.interest_rate, s.interest_method, s.payment_mode, s.payment_ref, s.vehicle_no, s.notes, s.created_by_name, s.updated_by_name, s.created_at, s.updated_at`;

function toSaleRow(r: SaleDbRow): SaleRow {
  const total = n(r.total);
  const paid = n(r.amount_paid);
  return {
    id: r.id,
    billNo: r.bill_no,
    brand: (isBrand(r.brand) ? r.brand : "rupa") as BrandKey,
    branchId: r.branch_id,
    branchName: r.branch_name ?? `Branch ${r.branch_id}`,
    customerId: r.customer_id,
    customerName: r.customer_name,
    customerPhone: r.customer_phone ?? "",
    customerVillage: r.customer_village,
    customerPhoto: r.customer_photo ?? "",
    saleDate: r.sale_ymd,
    totalBags: n(r.total_bags),
    subtotal: n(r.subtotal),
    discount: n(r.discount),
    total,
    amountPaid: paid,
    initialPaid: n(r.initial_paid),
    due: Math.max(0, Math.round((total - paid) * 100) / 100),
    interestRate: n(r.interest_rate),
    interestMethod: isInterestMethod(r.interest_method) ? r.interest_method : "simple",
    paymentMode: r.payment_mode,
    paymentRef: r.payment_ref,
    vehicleNo: r.vehicle_no,
    notes: r.notes,
    createdByName: r.created_by_name,
    updatedByName: r.updated_by_name,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    itemsSummary: r.items_summary ?? "",
  };
}

type ItemRow = RowDataPacket & { sale_id: number; product_id: number | null; product_name: string; bag_size_kg: string | null; bags: number; rate: string; amount: string };
const ITEM_COLS = "sale_id, product_id, product_name, bag_size_kg, bags, rate, amount";
const toItem = (r: ItemRow): SaleItem => ({
  productId: r.product_id ?? null,
  productName: r.product_name,
  bagSizeKg: r.bag_size_kg === null ? null : n(r.bag_size_kg),
  bags: n(r.bags),
  rate: n(r.rate),
  amount: n(r.amount),
});

type PaymentRow = RowDataPacket & { id: number; sale_id: number; amount: string; paid_ymd: string; mode: string; note: string; created_by_name: string; updated_by_name: string };
const PAYMENT_COLS = "id, sale_id, amount, DATE_FORMAT(paid_on, '%Y-%m-%d') AS paid_ymd, mode, note, created_by_name, updated_by_name";
const toPayment = (r: PaymentRow): SalePayment => ({
  id: r.id,
  saleId: r.sale_id,
  amount: n(r.amount),
  paidOn: r.paid_ymd,
  mode: r.mode,
  note: r.note,
  createdByName: r.created_by_name,
  updatedByName: r.updated_by_name,
});

const ITEMS_SUMMARY = `(SELECT GROUP_CONCAT(CONCAT(i.product_name, ' × ', i.bags) ORDER BY i.sort_order SEPARATOR ', ') FROM sale_items i WHERE i.sale_id = s.id) AS items_summary`;

/** Bill + lines + payments → full Sale with its credit ledger (as of today). */
function buildSale(r: SaleDbRow, items: ItemRow[], payments: PaymentRow[]): Sale {
  const { itemsSummary: _s, ...row } = toSaleRow(r);
  const pays = payments.map(toPayment);
  const credit = creditLedger({ saleDate: row.saleDate, total: row.total, initialPaid: row.initialPaid, ratePct: row.interestRate, method: row.interestMethod, payments: pays, asOf: todayYmd() });
  return { ...row, items: items.map(toItem), payments: pays, credit };
}

/* ------------------------------ validation ------------------------------ */

type Clean = {
  branchId: number;
  brand: BrandKey;
  billNo: string;
  customerId: number | null;
  customer: { name: string; phone: string; village: string; photo: string };
  saleDate: string;
  items: { productId: number | null; productName: string; bagSizeKg: number | null; bags: number; ratePaise: number; amountPaise: number }[];
  bags: number;
  subtotalPaise: number;
  discountPaise: number;
  totalPaise: number;
  paidPaise: number;
  interestRate: number;
  interestMethod: InterestMethod;
  paymentMode: string;
  paymentRef: string;
  vehicleNo: string;
  notes: string;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : typeof v === "number" ? String(v) : "");
const BILL_NO_RE = /^[A-Za-z0-9][A-Za-z0-9\-/_.]{0,31}$/;
const PHOTO_RE = /^\/media\/[A-Za-z0-9._-]+$/;
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateSale(user: AppUser, body: Record<string, unknown>, fixedBranch?: number): Clean {
  const fields: Record<string, string> = {};
  const input = body as Partial<SaleInput>;

  // branch
  let branchId = 0;
  if (user.role === "staff") branchId = staffBranch(user);
  else if (fixedBranch && (input.branchId === undefined || input.branchId === null)) branchId = fixedBranch;
  else {
    const b = Number(input.branchId);
    if (!Number.isInteger(b) || b <= 0) fields.branchId = "Choose the branch for this bill.";
    else branchId = b;
  }

  // brand + bill number
  const brand: BrandKey = isBrand(input.brand) ? input.brand : "rupa";
  if (input.brand !== undefined && input.brand !== null && input.brand !== "" && !isBrand(input.brand)) fields.brand = "Choose Rupa Feeds or RK Feeds.";
  const billNo = str(input.billNo, 40);
  if (billNo && !BILL_NO_RE.test(billNo)) fields.billNo = "Use up to 32 letters, numbers, - / _ or . (no spaces).";

  // customer: name required, phone optional
  const c = (typeof input.customer === "object" && input.customer) || ({} as SaleInput["customer"]);
  const name = str(c.name, 120);
  const rawPhone = str(c.phone, 30);
  const phone = rawPhone ? normalizePhone(rawPhone) : "";
  const village = str(c.village, 160);
  const photo = str(c.photo, 255);
  if (!name) fields["customer.name"] = "Enter the customer's name.";
  if (rawPhone && !isValidPhone(phone)) fields["customer.phone"] = "Enter a 10-digit mobile number, or leave it empty.";
  if (photo && !PHOTO_RE.test(photo)) fields["customer.photo"] = "Upload the photo again.";
  const cid = Number(input.customerId);
  const customerId = Number.isInteger(cid) && cid > 0 ? cid : null;

  // date
  const saleDate = str(input.saleDate, 10);
  const today = todayYmd();
  if (!YMD_RE.test(saleDate) || Number.isNaN(Date.parse(saleDate))) fields.saleDate = "Choose the bill date.";
  else if (saleDate > today) fields.saleDate = "The bill date can't be in the future.";
  else if (saleDate < "2000-01-01") fields.saleDate = "That date is too far in the past.";

  // items
  const rawItems = Array.isArray(input.items) ? input.items : [];
  const items: Clean["items"] = [];
  if (!rawItems.length) fields.items = "Add at least one feed to the bill.";
  if (rawItems.length > MAX_ITEMS) fields.items = `A bill can have at most ${MAX_ITEMS} lines.`;
  rawItems.slice(0, MAX_ITEMS).forEach((it, i) => {
    const productName = str(it?.productName, 120);
    const pid = Number(it?.productId);
    const productId = Number.isInteger(pid) && pid > 0 ? pid : null;
    const bags = Number(it?.bags);
    const ratePaise = toPaise(it?.rate);
    const sizeRaw = it?.bagSizeKg;
    const size = sizeRaw === "" || sizeRaw === null || sizeRaw === undefined ? null : Number(sizeRaw);
    if (!productName) fields[`items.${i}.productName`] = "Choose or type the feed name.";
    if (!Number.isInteger(bags) || bags <= 0) fields[`items.${i}.bags`] = "Enter the number of bags (a whole number).";
    else if (bags > 100000) fields[`items.${i}.bags`] = "That's too many bags for one line.";
    if (ratePaise === null || ratePaise < 0) fields[`items.${i}.rate`] = "Enter the rate per bag.";
    else if (ratePaise > 1_000_000_00) fields[`items.${i}.rate`] = "That rate is too high.";
    if (size !== null && (!Number.isFinite(size) || size <= 0 || size > 1000)) fields[`items.${i}.bagSizeKg`] = "Bag size must be between 0 and 1000 kg.";
    if (productName && Number.isInteger(bags) && bags > 0 && ratePaise !== null && ratePaise >= 0) {
      items.push({ productId, productName, bagSizeKg: size === null ? null : Math.round(size * 100) / 100, bags, ratePaise, amountPaise: bags * ratePaise });
    }
  });

  const subtotalPaise = items.reduce((a, it) => a + it.amountPaise, 0);
  const bagsTotal = items.reduce((a, it) => a + it.bags, 0);
  const discountPaise = toPaise(input.discount) ?? 0;
  if (discountPaise < 0) fields.discount = "The discount can't be negative.";
  else if (discountPaise > subtotalPaise) fields.discount = "The discount can't be more than the bill amount.";
  const totalPaise = subtotalPaise - Math.max(0, Math.min(discountPaise, subtotalPaise));

  // payment
  const paymentMode = str(input.paymentMode, 20);
  if (!isPaymentMode(paymentMode)) fields.paymentMode = "Choose how the customer paid.";
  const paidRaw = toPaise(input.amountPaid);
  const paidPaise = paidRaw === null ? (paymentMode === "credit" ? 0 : totalPaise) : paidRaw;
  if (paidPaise < 0) fields.amountPaid = "The amount paid can't be negative.";
  else if (paidPaise > totalPaise) fields.amountPaid = "The amount paid can't be more than the bill total.";

  // monthly interest — only for credit bills
  let interestRate = 0;
  let interestMethod: InterestMethod = "simple";
  if (paymentMode === "credit") {
    if (input.interestMethod !== undefined && input.interestMethod !== "" && !isInterestMethod(input.interestMethod)) fields.interestMethod = "Choose how interest is worked out.";
    else if (isInterestMethod(input.interestMethod)) interestMethod = input.interestMethod;
    const r = input.interestRate === "" || input.interestRate === null || input.interestRate === undefined ? 0 : Number(input.interestRate);
    if (!Number.isFinite(r) || r < 0 || r > MAX_INTEREST) fields.interestRate = `Enter the monthly interest between 0 and ${MAX_INTEREST}%.`;
    else interestRate = Math.round(r * 100) / 100;
  }

  if (Object.keys(fields).length) invalid(fields);

  return {
    branchId,
    brand,
    billNo,
    customerId,
    customer: { name, phone, village, photo },
    saleDate,
    items,
    bags: bagsTotal,
    subtotalPaise,
    discountPaise,
    totalPaise,
    paidPaise,
    interestRate,
    interestMethod,
    paymentMode,
    paymentRef: paymentMode === "cash" || paymentMode === "credit" ? "" : str(input.paymentRef, 64),
    vehicleNo: str(input.vehicleNo, 20).toUpperCase(),
    notes: str(input.notes, 500),
  };
}

/* ------------------------------ writes ------------------------------ */

type IdRow = RowDataPacket & { id: number; phone: string | null };

/**
 * Picks the customer for a bill:
 * phone given → the customer with that phone (or the picked phone-less customer gets it, or a new one);
 * no phone → the picked customer, or a new customer without a phone.
 */
async function upsertCustomer(tx: Tx, c: Clean["customer"], pickedId: number | null): Promise<number> {
  const update = async (id: number, phone: string | null) => {
    await tx.execute(
      `UPDATE customers SET name = ?, village = IF(? <> '', ?, village), photo = IF(? <> '', ?, photo)${phone ? ", phone = ?" : ""} WHERE id = ?`,
      phone ? [c.name, c.village, c.village, c.photo, c.photo, phone, id] : [c.name, c.village, c.village, c.photo, c.photo, id]
    );
    return id;
  };
  const picked = pickedId ? (await tx.query<IdRow>("SELECT id, phone FROM customers WHERE id = ? LIMIT 1", [pickedId]))[0] : undefined;
  if (c.phone) {
    const [byPhone] = await tx.query<IdRow>("SELECT id, phone FROM customers WHERE phone = ? LIMIT 1", [c.phone]);
    if (byPhone) return update(byPhone.id, null);
    if (picked && !picked.phone) return update(picked.id, c.phone);
    const res = await tx.execute("INSERT INTO customers (name, phone, village, photo) VALUES (?, ?, ?, ?)", [c.name, c.phone, c.village, c.photo]);
    return res.insertId;
  }
  if (picked) return update(picked.id, null);
  const res = await tx.execute("INSERT INTO customers (name, phone, village, photo) VALUES (?, NULL, ?, ?)", [c.name, c.village, c.photo]);
  return res.insertId;
}

async function nextBillNo(tx: Tx, brand: BrandKey, branchId: number, saleDate: string): Promise<string> {
  const year = Number(saleDate.slice(0, 4));
  await tx.execute("INSERT INTO bill_counters (brand, branch_id, year, last_no) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE last_no = last_no + 1", [brand, branchId, year]);
  const [row] = await tx.query<RowDataPacket & { last_no: number }>("SELECT last_no FROM bill_counters WHERE brand = ? AND branch_id = ? AND year = ?", [brand, branchId, year]);
  return `${brandPrefix(brand)}${branchId}-${year}-${String(row.last_no).padStart(5, "0")}`;
}

async function writeItems(tx: Tx, saleId: number, items: Clean["items"]) {
  const ids = [...new Set(items.map((i) => i.productId).filter((x): x is number => x !== null))];
  if (ids.length) {
    const found = await tx.query<RowDataPacket & { id: number }>(`SELECT id FROM billing_products WHERE id IN (${ids.map(() => "?").join(",")})`, ids);
    const ok = new Set(found.map((f) => f.id));
    const fields: Record<string, string> = {};
    items.forEach((it, i) => {
      if (it.productId !== null && !ok.has(it.productId)) fields[`items.${i}.productName`] = "This feed type was removed. Choose it again.";
    });
    if (Object.keys(fields).length) invalid(fields);
  }
  await tx.execute("DELETE FROM sale_items WHERE sale_id = ?", [saleId]);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    await tx.execute("INSERT INTO sale_items (sale_id, product_id, product_name, bag_size_kg, bags, rate, amount, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
      saleId,
      it.productId,
      it.productName,
      it.bagSizeKg,
      it.bags,
      it.ratePaise / 100,
      it.amountPaise / 100,
      i,
    ]);
  }
}

const dupBillNo = (e: unknown) =>
  (e as { code?: string }).code === "ER_DUP_ENTRY" && String((e as Error).message).includes("bill_no")
    ? new ApiError(409, "DUPLICATE", "Another bill already has this bill number.", { billNo: "Another bill already has this bill number." })
    : e;

/**
 * Rebuilds a bill's ledger from its payments and stores what has been paid
 * towards the bill amount. Rejects changes that would leave the customer
 * having paid more than they owe, or payments dated before the bill.
 */
async function syncPaid(tx: Tx, saleId: number, field: "amount" | "total" = "amount") {
  const [s] = await tx.query<RowDataPacket & { ymd: string; total: string; initial_paid: string; interest_rate: string; interest_method: string }>(
    "SELECT DATE_FORMAT(sale_date, '%Y-%m-%d') AS ymd, total, initial_paid, interest_rate, interest_method FROM sales WHERE id = ?",
    [saleId]
  );
  const pays = (await tx.query<PaymentRow>(`SELECT ${PAYMENT_COLS} FROM sale_payments WHERE sale_id = ?`, [saleId])).map(toPayment);
  if (pays.some((p) => p.paidOn < s.ymd)) {
    throw field === "total"
      ? new ApiError(422, "VALIDATION", "Some payments for this bill are dated before the new bill date.", { saleDate: "Payments were received before this date." })
      : new ApiError(422, "VALIDATION", "The payment date can't be before the bill date.", { paidOn: "The payment date can't be before the bill date." });
  }
  const l = creditLedger({ saleDate: s.ymd, total: n(s.total), initialPaid: n(s.initial_paid), ratePct: n(s.interest_rate), method: s.interest_method, payments: pays, asOf: todayYmd() });
  if (l.overpaid > 0) {
    const msg =
      field === "total"
        ? `The payments already received for this bill are ${formatMoney(l.overpaid)} more than the new bill amount. Edit or remove a payment first.`
        : `That's ${formatMoney(l.overpaid)} more than the amount outstanding.`;
    throw new ApiError(422, "VALIDATION", msg, field === "total" ? { amountPaid: msg } : { amount: msg });
  }
  const paid = Math.min(Math.round((n(s.initial_paid) + l.principalPaid) * 100), Math.round(n(s.total) * 100)) / 100;
  await tx.execute("UPDATE sales SET amount_paid = ? WHERE id = ?", [paid, saleId]);
}

export async function createSale(user: AppUser, body: Record<string, unknown>): Promise<Sale> {
  requireDb();
  const v = validateSale(user, body);
  await assertBranch(v.branchId);
  const id = await transaction(async (tx) => {
    const customerId = await upsertCustomer(tx, v.customer, v.customerId);
    const billNo = v.billNo || (await nextBillNo(tx, v.brand, v.branchId, v.saleDate));
    try {
      const res = await tx.execute(
        `INSERT INTO sales (bill_no, brand, branch_id, customer_id, customer_name, customer_phone, customer_village, customer_photo, sale_date, total_bags,
          subtotal, discount, total, amount_paid, initial_paid, interest_rate, interest_method, payment_mode, payment_ref, vehicle_no, notes, created_by, created_by_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          billNo,
          v.brand,
          v.branchId,
          customerId,
          v.customer.name,
          v.customer.phone,
          v.customer.village,
          v.customer.photo,
          v.saleDate,
          v.bags,
          v.subtotalPaise / 100,
          v.discountPaise / 100,
          v.totalPaise / 100,
          v.paidPaise / 100,
          v.paidPaise / 100,
          v.interestRate,
          v.interestMethod,
          v.paymentMode,
          v.paymentRef,
          v.vehicleNo,
          v.notes,
          user.id,
          user.name,
        ]
      );
      await writeItems(tx, res.insertId, v.items);
      return res.insertId;
    } catch (e) {
      throw dupBillNo(e);
    }
  });
  return getSale(user, id);
}

export async function updateSale(user: AppUser, id: number, body: Record<string, unknown>): Promise<Sale> {
  requireDb();
  const existing = await getSale(user, id); // also enforces the branch scope
  if (existing.paymentMode !== "credit") {
    throw new ApiError(409, "LOCKED", "Only credit bills can be edited. Paid bills are final — ask the super admin to delete and re-create it if it's wrong.");
  }
  const v = validateSale(user, { customerId: existing.customerId, ...body }, existing.branchId);
  if (v.paymentMode !== "credit") {
    throw new ApiError(422, "VALIDATION", "A credit bill stays a credit bill. To take the money, use “Mark as paid” or “Part payment” on the bill.", {
      paymentMode: "Use “Mark as paid” on the bill instead.",
    });
  }
  if (user.role === "staff" && v.branchId !== existing.branchId) throw notFound();
  await assertBranch(v.branchId);
  await transaction(async (tx) => {
    const customerId = await upsertCustomer(tx, v.customer, v.customerId);
    try {
      await tx.execute(
        `UPDATE sales SET bill_no = ?, brand = ?, branch_id = ?, customer_id = ?, customer_name = ?, customer_phone = ?, customer_village = ?, customer_photo = ?,
          sale_date = ?, total_bags = ?, subtotal = ?, discount = ?, total = ?, initial_paid = ?, interest_rate = ?, interest_method = ?, payment_mode = ?, payment_ref = ?,
          vehicle_no = ?, notes = ?, updated_by_name = ?
         WHERE id = ?`,
        [
          v.billNo || existing.billNo,
          v.brand,
          v.branchId,
          customerId,
          v.customer.name,
          v.customer.phone,
          v.customer.village,
          v.customer.photo,
          v.saleDate,
          v.bags,
          v.subtotalPaise / 100,
          v.discountPaise / 100,
          v.totalPaise / 100,
          v.paidPaise / 100,
          v.interestRate,
          v.interestMethod,
          v.paymentMode,
          v.paymentRef,
          v.vehicleNo,
          v.notes,
          user.name,
          id,
        ]
      );
    } catch (e) {
      throw dupBillNo(e);
    }
    await writeItems(tx, id, v.items);
    await syncPaid(tx, id, "total");
  });
  return getSale(user, id);
}

/** Changes only the bill number (any time after billing). */
export async function renameBill(user: AppUser, id: number, body: Record<string, unknown>): Promise<Sale> {
  requireDb();
  await getSale(user, id);
  const billNo = str(body.billNo, 40);
  if (!BILL_NO_RE.test(billNo)) invalid({ billNo: billNo ? "Use up to 32 letters, numbers, - / _ or . (no spaces)." : "Enter the bill number." });
  try {
    await execute("UPDATE sales SET bill_no = ?, updated_by_name = ? WHERE id = ?", [billNo, user.name, id]);
  } catch (e) {
    throw dupBillNo(e);
  }
  return getSale(user, id);
}

/* ------------------------------ payments ------------------------------ */

function validatePayment(body: Record<string, unknown>) {
  const fields: Record<string, string> = {};
  const amount = toPaise(body.amount);
  const paidOn = str(body.paidOn, 10) || todayYmd();
  const mode = str(body.mode, 20) || "cash";
  if (amount === null || amount <= 0) fields.amount = "Enter the amount received.";
  else if (amount > 1_000_000_000_00) fields.amount = "That amount is too large.";
  if (!YMD_RE.test(paidOn) || Number.isNaN(Date.parse(paidOn))) fields.paidOn = "Choose the payment date.";
  else if (paidOn > todayYmd()) fields.paidOn = "The payment date can't be in the future.";
  if (!RECEIPT_MODES.some((m) => m.value === mode)) fields.mode = "Choose how the money was received.";
  if (Object.keys(fields).length) invalid(fields);
  return { amount: (amount as number) / 100, paidOn, mode, note: str(body.note, 255) };
}

/** Records money received later against one bill (pays interest first, then the balance). */
export async function addPayment(user: AppUser, id: number, body: Record<string, unknown>): Promise<Sale> {
  requireDb();
  await getSale(user, id);
  const p = validatePayment(body);
  await transaction(async (tx) => {
    await tx.execute("INSERT INTO sale_payments (sale_id, amount, paid_on, mode, note, created_by_name) VALUES (?, ?, ?, ?, ?, ?)", [id, p.amount, p.paidOn, p.mode, p.note, user.name]);
    await syncPaid(tx, id);
    await tx.execute("UPDATE sales SET updated_by_name = ? WHERE id = ?", [user.name, id]);
  });
  return getSale(user, id);
}

async function paymentSale(user: AppUser, paymentId: number): Promise<number> {
  const [row] = await query<RowDataPacket & { sale_id: number }>("SELECT sale_id FROM sale_payments WHERE id = ?", [paymentId]);
  if (!row) throw new ApiError(404, "NOT_FOUND", "That payment no longer exists.");
  await getSale(user, row.sale_id); // branch scope
  return row.sale_id;
}

/** Corrects a payment's amount, date, mode or note. */
export async function updatePayment(user: AppUser, paymentId: number, body: Record<string, unknown>): Promise<Sale> {
  requireDb();
  const saleId = await paymentSale(user, paymentId);
  const p = validatePayment(body);
  await transaction(async (tx) => {
    await tx.execute("UPDATE sale_payments SET amount = ?, paid_on = ?, mode = ?, note = ?, updated_by_name = ? WHERE id = ?", [p.amount, p.paidOn, p.mode, p.note, user.name, paymentId]);
    await syncPaid(tx, saleId);
  });
  return getSale(user, saleId);
}

export async function deletePayment(user: AppUser, paymentId: number): Promise<Sale> {
  requireDb();
  if (user.role !== "super_admin") throw new ApiError(403, "FORBIDDEN", "Only the super admin can delete payments. Edit the payment instead.");
  const saleId = await paymentSale(user, paymentId);
  await transaction(async (tx) => {
    await tx.execute("DELETE FROM sale_payments WHERE id = ?", [paymentId]);
    await syncPaid(tx, saleId);
  });
  return getSale(user, saleId);
}

/**
 * A payment from a customer against everything they owe (at the user's
 * branch for staff): split over their open bills, oldest first.
 */
export async function payCustomer(user: AppUser, customerId: number, body: Record<string, unknown>) {
  requireDb();
  const p = validatePayment(body);
  const { sales } = await getCustomer(user, customerId);
  let left = Math.round(p.amount * 100);
  const open = sales
    .filter((s) => s.saleDate <= p.paidOn)
    .map((s) => ({
      s,
      owed: Math.round(creditLedger({ saleDate: s.saleDate, total: s.total, initialPaid: s.initialPaid, ratePct: s.interestRate, method: s.interestMethod, payments: s.payments, asOf: p.paidOn }).outstanding * 100),
    }))
    .filter((x) => x.owed > 0)
    .sort((a, b) => (a.s.saleDate === b.s.saleDate ? a.s.id - b.s.id : a.s.saleDate < b.s.saleDate ? -1 : 1));
  const totalOwed = open.reduce((a, x) => a + x.owed, 0);
  if (!open.length) invalid({ amount: "Nothing is outstanding for this customer on that date." });
  if (left > totalOwed) invalid({ amount: `That's more than the ${formatMoney(totalOwed / 100)} outstanding on that date.` });
  const touched: string[] = [];
  await transaction(async (tx) => {
    for (const x of open) {
      if (left <= 0) break;
      const part = Math.min(left, x.owed);
      left -= part;
      await tx.execute("INSERT INTO sale_payments (sale_id, amount, paid_on, mode, note, created_by_name) VALUES (?, ?, ?, ?, ?, ?)", [x.s.id, part / 100, p.paidOn, p.mode, p.note, user.name]);
      await syncPaid(tx, x.s.id);
      touched.push(x.s.billNo);
    }
  });
  return { bills: touched };
}

export async function deleteSale(user: AppUser, id: number) {
  requireDb();
  if (user.role !== "super_admin") throw new ApiError(403, "FORBIDDEN", "Only the super admin can delete bills. Edit the bill instead, or ask the super admin.");
  await getSale(user, id);
  await execute("DELETE FROM sales WHERE id = ?", [id]);
}

/* ------------------------------ reads ------------------------------ */

export async function getSale(user: AppUser, id: number): Promise<Sale> {
  requireDb();
  const scope = readScope(user);
  const rows = await query<SaleDbRow>(
    `SELECT ${SALE_COLS} FROM sales s LEFT JOIN branches b ON b.id = s.branch_id WHERE s.id = ?${scope ? " AND s.branch_id = ?" : ""} LIMIT 1`,
    scope ? [id, scope] : [id]
  );
  if (!rows.length) throw notFound();
  const [items, payments] = await Promise.all([
    query<ItemRow>(`SELECT ${ITEM_COLS} FROM sale_items WHERE sale_id = ? ORDER BY sort_order, id`, [id]),
    query<PaymentRow>(`SELECT ${PAYMENT_COLS} FROM sale_payments WHERE sale_id = ? ORDER BY paid_on, id`, [id]),
  ]);
  return buildSale(rows[0], items, payments);
}

export type SaleFilters = { from?: string; to?: string; branch?: string; mode?: string; q?: string; due?: string; customer?: string; page?: string; pageSize?: string };

function salesWhere(user: AppUser, f: SaleFilters) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  const scope = readScope(user, f.branch);
  if (scope) {
    where.push("s.branch_id = ?");
    params.push(scope);
  }
  const ymd = /^\d{4}-\d{2}-\d{2}$/;
  if (f.from && ymd.test(f.from)) {
    where.push("s.sale_date >= ?");
    params.push(f.from);
  }
  if (f.to && ymd.test(f.to)) {
    where.push("s.sale_date <= ?");
    params.push(f.to);
  }
  if (f.mode && isPaymentMode(f.mode)) {
    where.push("s.payment_mode = ?");
    params.push(f.mode);
  }
  if (f.due === "1") where.push("s.amount_paid < s.total");
  const cid = Number(f.customer);
  if (Number.isInteger(cid) && cid > 0) {
    where.push("s.customer_id = ?");
    params.push(cid);
  }
  const q = (f.q ?? "").trim().slice(0, 60);
  if (q) {
    const digits = q.replace(/\D/g, "");
    const like = `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    if (digits.length >= 3 && digits.length === q.replace(/[\s+-]/g, "").length) {
      where.push("s.customer_phone LIKE ?");
      params.push(`%${normalizePhone(digits) || digits}%`);
    } else {
      where.push("(s.customer_name LIKE ? OR s.bill_no LIKE ? OR s.customer_village LIKE ?)");
      params.push(like, like, like);
    }
  }
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

const TOTALS_SQL = `COUNT(s.id) AS bills, COALESCE(SUM(s.total_bags), 0) AS bags, COALESCE(SUM(s.total), 0) AS amount,
  COALESCE(SUM(s.amount_paid), 0) AS paid, COALESCE(SUM(GREATEST(s.total - s.amount_paid, 0)), 0) AS due`;
type TotalsRow = RowDataPacket & { bills: number; bags: string; amount: string; paid: string; due: string };
const toTotals = (r: TotalsRow | undefined): SaleTotals => ({ bills: n(r?.bills), bags: n(r?.bags), amount: n(r?.amount), paid: n(r?.paid), due: n(r?.due) });

export async function listSales(user: AppUser, f: SaleFilters): Promise<SalesPage> {
  requireDb();
  const { sql, params } = salesWhere(user, f);
  const pageSize = Math.min(Math.max(Number(f.pageSize) || 25, 5), 200);
  const page = Math.max(Number(f.page) || 1, 1);
  const [rows, [totals]] = await Promise.all([
    query<SaleDbRow>(
      `SELECT ${SALE_COLS}, ${ITEMS_SUMMARY} FROM sales s LEFT JOIN branches b ON b.id = s.branch_id ${sql}
       ORDER BY s.sale_date DESC, s.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize]
    ),
    query<TotalsRow>(`SELECT ${TOTALS_SQL} FROM sales s ${sql}`, params),
  ]);
  return { rows: rows.map(toSaleRow), total: n(totals?.bills), page, pageSize, totals: toTotals(totals) };
}

/** Every matching bill with its lines, for CSV export (capped). */
export async function exportSales(user: AppUser, f: SaleFilters) {
  requireDb();
  const { sql, params } = salesWhere(user, f);
  const rows = await query<SaleDbRow>(
    `SELECT ${SALE_COLS}, ${ITEMS_SUMMARY} FROM sales s LEFT JOIN branches b ON b.id = s.branch_id ${sql} ORDER BY s.sale_date, s.id LIMIT 20000`,
    params
  );
  return rows.map(toSaleRow);
}

/* ------------------------------ customers ------------------------------ */

type CustomerDbRow = RowDataPacket & {
  id: number;
  name: string;
  phone: string | null;
  village: string;
  photo: string;
  notes: string;
  created_at: Date;
  bills: number;
  bags: string;
  spent: string;
  due: string;
  last_purchase: string | null;
};

const toCustomer = (r: CustomerDbRow): CustomerSummary => ({
  id: r.id,
  name: r.name,
  phone: r.phone ?? "",
  village: r.village,
  photo: r.photo ?? "",
  notes: r.notes,
  createdAt: iso(r.created_at),
  bills: n(r.bills),
  bags: n(r.bags),
  spent: n(r.spent),
  due: n(r.due),
  lastPurchase: r.last_purchase,
});

const CUSTOMER_AGG = `c.id, c.name, c.phone, c.village, c.photo, c.notes, c.created_at,
  COUNT(s.id) AS bills, COALESCE(SUM(s.total_bags), 0) AS bags, COALESCE(SUM(s.total), 0) AS spent,
  COALESCE(SUM(GREATEST(s.total - s.amount_paid, 0)), 0) AS due, DATE_FORMAT(MAX(s.sale_date), '%Y-%m-%d') AS last_purchase`;

/**
 * Search by name, village or phone. Staff only see customers who bought at
 * their branch, with history from their branch only.
 */
export async function searchCustomers(user: AppUser, rawQ: string, opts: { limit?: number; branch?: string; dueOnly?: boolean } = {}): Promise<CustomerSummary[]> {
  requireDb();
  const scope = readScope(user, opts.branch);
  const q = rawQ.trim().slice(0, 60);
  const digits = q.replace(/\D/g, "");
  const isPhone = digits.length >= 3 && digits.length === q.replace(/[\s+-]/g, "").length;
  const phone = isPhone ? normalizePhone(digits) || digits : "";
  const like = `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);

  const where: string[] = [];
  const params: (string | number)[] = [];
  if (scope) params.push(scope);
  if (q) {
    if (isPhone) {
      where.push("c.phone LIKE ?");
      params.push(`%${phone}%`);
    } else {
      where.push("(c.name LIKE ? OR c.village LIKE ?)");
      params.push(like, like);
    }
  }
  const having: string[] = [];
  // staff (and a super admin filtering by branch) only see customers who bought at that branch
  if (scope) having.push("COUNT(s.id) > 0");
  if (opts.dueOnly) having.push("COALESCE(SUM(GREATEST(s.total - s.amount_paid, 0)), 0) > 0");

  const rows = await query<CustomerDbRow>(
    `SELECT ${CUSTOMER_AGG}
     FROM customers c LEFT JOIN sales s ON s.customer_id = c.id${scope ? " AND s.branch_id = ?" : ""}
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     GROUP BY c.id
     ${having.length ? `HAVING ${having.join(" AND ")}` : ""}
     ORDER BY (c.phone = ?) DESC, MAX(s.sale_date) IS NULL, MAX(s.sale_date) DESC, c.name
     LIMIT ?`,
    [...params, phone, limit]
  );
  return rows.map(toCustomer);
}

export async function getCustomer(user: AppUser, id: number): Promise<{ customer: CustomerSummary; sales: Sale[]; credit: CustomerCredit }> {
  requireDb();
  const scope = readScope(user);
  const rows = await query<CustomerDbRow>(
    `SELECT ${CUSTOMER_AGG} FROM customers c LEFT JOIN sales s ON s.customer_id = c.id${scope ? " AND s.branch_id = ?" : ""} WHERE c.id = ? GROUP BY c.id`,
    scope ? [scope, id] : [id]
  );
  if (!rows.length || (user.role === "staff" && !Number(rows[0].bills))) throw new ApiError(404, "NOT_FOUND", "That customer doesn't exist at your branch.");
  const saleRows = await query<SaleDbRow>(
    `SELECT ${SALE_COLS} FROM sales s LEFT JOIN branches b ON b.id = s.branch_id
     WHERE s.customer_id = ?${scope ? " AND s.branch_id = ?" : ""} ORDER BY s.sale_date DESC, s.id DESC LIMIT 300`,
    scope ? [id, scope] : [id]
  );
  const ids = saleRows.map((s) => s.id);
  const inList = ids.map(() => "?").join(",");
  const [items, payments] = ids.length
    ? await Promise.all([
        query<ItemRow>(`SELECT ${ITEM_COLS} FROM sale_items WHERE sale_id IN (${inList}) ORDER BY sort_order, id`, ids),
        query<PaymentRow>(`SELECT ${PAYMENT_COLS} FROM sale_payments WHERE sale_id IN (${inList}) ORDER BY paid_on, id`, ids),
      ])
    : [[], []];
  const sales = saleRows.map((r) =>
    buildSale(
      r,
      items.filter((i) => i.sale_id === r.id),
      payments.filter((p) => p.sale_id === r.id)
    )
  );

  // credit history: every bill that wasn't fully paid at the counter
  const credit: CustomerCredit = { creditPurchases: 0, paymentsReceived: 0, interestCharged: 0, outstanding: 0, history: [] };
  for (const s of sales) {
    if (s.credit.credit <= 0 && !s.payments.length) continue;
    credit.creditPurchases += s.total;
    credit.paymentsReceived += s.initialPaid + s.credit.paymentsTotal;
    credit.interestCharged += s.credit.interestCharged;
    credit.outstanding += s.credit.outstanding;
    for (const e of s.credit.entries) credit.history.push({ ...e, saleId: s.id, billNo: s.billNo });
  }
  const r2 = (v: number) => Math.round(v * 100) / 100;
  credit.creditPurchases = r2(credit.creditPurchases);
  credit.paymentsReceived = r2(credit.paymentsReceived);
  credit.interestCharged = r2(credit.interestCharged);
  credit.outstanding = r2(credit.outstanding);
  const order = { bill: 0, counter: 1, interest: 2, payment: 3 } as const;
  credit.history.sort((a, b) => (a.date === b.date ? (a.saleId === b.saleId ? order[a.kind] - order[b.kind] : a.saleId - b.saleId) : a.date < b.date ? -1 : 1));

  return { customer: toCustomer(rows[0]), sales, credit };
}

export async function updateCustomer(user: AppUser, id: number, body: Record<string, unknown>): Promise<Customer> {
  requireDb();
  if (user.role === "staff") {
    // staff may only edit customers who bought at their branch
    const rows = await query<RowDataPacket>("SELECT 1 FROM sales WHERE customer_id = ? AND branch_id = ? LIMIT 1", [id, staffBranch(user)]);
    if (!rows.length) throw new ApiError(404, "NOT_FOUND", "That customer doesn't exist at your branch.");
  }
  const fields: Record<string, string> = {};
  const name = str(body.name, 120);
  const rawPhone = str(body.phone, 30);
  const phone = rawPhone ? normalizePhone(rawPhone) : "";
  const photo = str(body.photo, 255);
  if (!name) fields.name = "Enter the customer's name.";
  if (rawPhone && !isValidPhone(phone)) fields.phone = "Enter a 10-digit mobile number, or leave it empty.";
  if (photo && !PHOTO_RE.test(photo)) fields.photo = "Upload the photo again.";
  if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", "Please fix the highlighted fields.", fields);
  try {
    const res = await execute("UPDATE customers SET name = ?, phone = ?, village = ?, photo = ?, notes = ? WHERE id = ?", [
      name,
      phone || null,
      str(body.village, 160),
      photo,
      str(body.notes, 500),
      id,
    ]);
    if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "That customer doesn't exist.");
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new ApiError(409, "DUPLICATE", "Another customer already has this phone number.", { phone: "Another customer already has this phone number." });
    }
    throw e;
  }
  return (await getCustomer(user, id)).customer;
}

/* ------------------------------ reports ------------------------------ */

export async function billingStats(user: AppUser, branch?: string): Promise<BillingStats> {
  requireDb();
  const scope = readScope(user, branch);
  const today = todayYmd();
  const monthStart = `${today.slice(0, 8)}01`;
  const from30 = new Date(Date.parse(today) - 29 * 86400000).toISOString().slice(0, 10);
  const b = scope ? " AND s.branch_id = ?" : "";
  const bp = scope ? [scope] : [];

  const [[t], [m], byBranch, top, daily, recent, due] = await Promise.all([
    query<TotalsRow>(`SELECT ${TOTALS_SQL} FROM sales s WHERE s.sale_date = ?${b}`, [today, ...bp]),
    query<TotalsRow>(`SELECT ${TOTALS_SQL} FROM sales s WHERE s.sale_date >= ?${b}`, [monthStart, ...bp]),
    user.role === "super_admin" && !scope
      ? query<TotalsRow & { branch_id: number; branch_name: string }>(
          `SELECT br.id AS branch_id, br.title AS branch_name, ${TOTALS_SQL}
           FROM branches br LEFT JOIN sales s ON s.branch_id = br.id AND s.sale_date >= ?
           GROUP BY br.id, br.title, br.sort_order ORDER BY COALESCE(SUM(s.total), 0) DESC, br.sort_order`,
          [monthStart]
        )
      : Promise.resolve([]),
    query<RowDataPacket & { product_name: string; bags: string; amount: string }>(
      `SELECT i.product_name, SUM(i.bags) AS bags, SUM(i.amount) AS amount FROM sale_items i JOIN sales s ON s.id = i.sale_id
       WHERE s.sale_date >= ?${b} GROUP BY i.product_name ORDER BY SUM(i.bags) DESC LIMIT 6`,
      [monthStart, ...bp]
    ),
    query<RowDataPacket & { d: string; amount: string; bags: string }>(
      `SELECT DATE_FORMAT(s.sale_date, '%Y-%m-%d') AS d, SUM(s.total) AS amount, SUM(s.total_bags) AS bags FROM sales s
       WHERE s.sale_date >= ?${b} GROUP BY s.sale_date ORDER BY s.sale_date`,
      [from30, ...bp]
    ),
    query<SaleDbRow>(
      `SELECT ${SALE_COLS}, ${ITEMS_SUMMARY} FROM sales s LEFT JOIN branches b ON b.id = s.branch_id
       ${scope ? "WHERE s.branch_id = ?" : ""} ORDER BY s.id DESC LIMIT 8`,
      bp
    ),
    query<RowDataPacket & { id: number; name: string; phone: string | null; due: string }>(
      `SELECT c.id, c.name, c.phone, SUM(s.total - s.amount_paid) AS due FROM sales s JOIN customers c ON c.id = s.customer_id
       WHERE s.amount_paid < s.total${b} GROUP BY c.id, c.name, c.phone ORDER BY SUM(s.total - s.amount_paid) DESC LIMIT 6`,
      bp
    ),
  ]);

  // fill missing days so the chart has a bar for each of the last 30 days
  const byDay = new Map(daily.map((d) => [d.d, d]));
  const days: BillingStats["daily"] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.parse(today) - i * 86400000).toISOString().slice(0, 10);
    const row = byDay.get(d);
    days.push({ date: d, amount: n(row?.amount), bags: n(row?.bags) });
  }

  return {
    today: toTotals(t),
    month: toTotals(m),
    byBranch: byBranch.map((r) => ({ ...toTotals(r), branchId: r.branch_id, branchName: r.branch_name })),
    topProducts: top.map((r) => ({ productName: r.product_name, bags: n(r.bags), amount: n(r.amount) })),
    daily: days,
    recent: recent.map(toSaleRow),
    dueCustomers: due.map((r) => ({ id: r.id, name: r.name, phone: r.phone ?? "", due: n(r.due) })),
  };
}
