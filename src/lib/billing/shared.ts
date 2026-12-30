/**
 * Billing types and helpers shared by the server (validation, SQL) and the
 * counter UI. No server-only imports here.
 */

export const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank transfer" },
  { value: "credit", label: "Credit (pay later)" },
  // no longer offered at the counter; kept so old bills still show / save
  { value: "card", label: "Card" },
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number]["value"];
export const isPaymentMode = (v: unknown): v is PaymentMode => PAYMENT_MODES.some((m) => m.value === v);
export const paymentLabel = (v: string) => PAYMENT_MODES.find((m) => m.value === v)?.label ?? v;
/** Modes offered for a new bill (card was removed at the client's request). */
export const COUNTER_MODES = PAYMENT_MODES.filter((m) => m.value !== "card");
/** How a later payment was received. */
export const RECEIPT_MODES = PAYMENT_MODES.filter((m) => m.value !== "credit" && m.value !== "card");

export const BRANDS = [
  { value: "rupa", label: "Rupa Feeds" },
  { value: "rk", label: "RK Feeds" },
] as const;
export type BrandKey = (typeof BRANDS)[number]["value"];
export const isBrand = (v: unknown): v is BrandKey => BRANDS.some((b) => b.value === v);
export const brandPrefix = (b: string) => (b === "rk" ? "RK" : "RF");

/** Category suggestions for feed types; the super admin can type others. */
export const FEED_CATEGORIES = ["Floating feed", "Sinking feed", "Polyculture feed"] as const;

export const MAX_ITEMS = 30;
export const MAX_INTEREST = 10; // % per month

export type BillingBranch = { id: number; name: string; address: string; billAddress: string; phone: string; signature: string; isActive: boolean };

/** Bill letterhead per brand (Admin → Bill settings). */
export type BrandInfo = { name: string; tagline: string; gstin: string; logo: string; stamp: string };
export type BillSettings = { title: string; signatoryLabel: string; footer: string; defaultInterestMethod: string; rupa: BrandInfo; rk: BrandInfo };

export type Customer = { id: number; name: string; phone: string; village: string; photo: string; notes: string; createdAt: string };

export type CustomerSummary = Customer & {
  bills: number;
  bags: number;
  spent: number;
  due: number;
  lastPurchase: string | null;
};

export type SaleItem = { productId: number | null; productName: string; bagSizeKg: number | null; bags: number; rate: number; amount: number };

/** A payment received after the bill (part or full). */
export type SalePayment = { id: number; saleId: number; amount: number; paidOn: string; mode: string; note: string; createdByName: string; updatedByName: string };

export type LedgerEntry = {
  date: string;
  kind: "bill" | "counter" | "interest" | "payment";
  amount: number;
  /** For payments: how much cleared interest / principal. */
  toInterest?: number;
  toPrincipal?: number;
  paymentId?: number;
  /** Running outstanding (principal + unpaid interest) after this entry. */
  balance: number;
};

export type CreditSummary = {
  /** Amount put on credit at billing (total − paid at the counter). */
  credit: number;
  ratePct: number;
  method: InterestMethod;
  interestCharged: number;
  interestPaid: number;
  principalPaid: number;
  paymentsTotal: number;
  principalDue: number;
  interestDue: number;
  /** Principal + unpaid interest as of today. */
  outstanding: number;
  /** Money received beyond what was owed (only after edits). */
  overpaid: number;
  nextInterestOn: string | null;
  entries: LedgerEntry[];
};

export type Sale = {
  id: number;
  billNo: string;
  brand: BrandKey;
  branchId: number;
  branchName: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  customerVillage: string;
  customerPhoto: string;
  saleDate: string; // YYYY-MM-DD
  totalBags: number;
  subtotal: number;
  discount: number;
  total: number;
  /** Paid so far towards the bill amount (counter + principal part of later payments). */
  amountPaid: number;
  /** Paid at the counter when the bill was made. */
  initialPaid: number;
  /** Principal still unpaid (interest not included). */
  due: number;
  interestRate: number;
  interestMethod: InterestMethod;
  paymentMode: string;
  paymentRef: string;
  vehicleNo: string;
  notes: string;
  createdByName: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
  items: SaleItem[];
  payments: SalePayment[];
  credit: CreditSummary;
};

/** A bill in lists: items summarised to one line. */
export type SaleRow = Omit<Sale, "items" | "payments" | "credit"> & { itemsSummary: string };

export type SaleTotals = { bills: number; bags: number; amount: number; paid: number; due: number };

export type SalesPage = { rows: SaleRow[]; total: number; page: number; pageSize: number; totals: SaleTotals };

export type SaleInput = {
  branchId?: number | null;
  brand?: string;
  billNo?: string;
  customerId?: number | null;
  customer: { name: string; phone?: string; village?: string; photo?: string };
  saleDate: string;
  items: { productId?: number | null; productName: string; bagSizeKg?: number | string | null; bags: number | string; rate: number | string }[];
  discount?: number | string;
  amountPaid?: number | string | null;
  interestRate?: number | string | null;
  interestMethod?: string;
  paymentMode: string;
  paymentRef?: string;
  vehicleNo?: string;
  notes?: string;
};

/** A feed type from the catalogue, with stock in hand per branch id. */
export type FeedProduct = {
  id: number;
  category: string;
  typeName: string;
  name: string;
  bagSizeKg: number | null;
  rate: number;
  isActive: boolean;
  sortOrder: number;
  stock: Record<number, number>;
};

export type StockMove = {
  id: number;
  branchId: number;
  branchName: string;
  productId: number;
  productName: string;
  qty: number;
  kind: "in" | "adjust";
  note: string;
  movedOn: string;
  createdByName: string;
};

export type BillingMeta = {
  user: { id: number; name: string; username: string; role: "super_admin" | "staff"; branchId: number | null; branchName: string | null };
  branches: BillingBranch[];
  /** Feed types (active ones) with stock. */
  catalogue: FeedProduct[];
  /** Other feed names sold before / on the website (free-text lines). */
  products: string[];
  settings: BillSettings;
  today: string;
};

export type BillingStats = {
  today: SaleTotals;
  month: SaleTotals;
  byBranch: (SaleTotals & { branchId: number; branchName: string })[];
  topProducts: { productName: string; bags: number; amount: number }[];
  daily: { date: string; amount: number; bags: number }[];
  recent: SaleRow[];
  dueCustomers: { id: number; name: string; phone: string; due: number }[];
};

/** A customer's credit across their bills (customer profile). */
export type CustomerCredit = {
  creditPurchases: number;
  paymentsReceived: number;
  interestCharged: number;
  outstanding: number;
  history: (LedgerEntry & { saleId: number; billNo: string })[];
};

export const feedName = (category: string, typeName: string) => `${category.trim()} – ${typeName.trim()}`;

/** Keeps the digits; drops a leading 91 / 0 on Indian mobile numbers. */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

export const isValidPhone = (digits: string) => /^\d{10}$/.test(digits);

export const formatPhone = (digits: string | null | undefined) => (!digits ? "—" : digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits);

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 2 });
/** ₹1,200 for whole rupees, ₹373.50 when there are paise. */
export const formatMoney = (n: number) => {
  const v = Number.isFinite(n) ? n : 0;
  return Math.round(v * 100) % 100 === 0 ? inr.format(v) : inr2.format(v);
};

const num = new Intl.NumberFormat("en-IN");
export const formatNumber = (n: number) => num.format(Number.isFinite(n) ? n : 0);

/** "2026-12-12" → "12 Dec 2026" (no timezone shifts). */
export function formatDay(ymd: string | null | undefined) {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}/.test(ymd)) return "—";
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Money as integer paise, so totals never drift. */
export const toPaise = (v: unknown): number | null => {
  if (v === "" || v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/,/g, "").trim());
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
};

/** Line and bill totals as the counter screen shows them (the server recomputes the same way). */
export function computeTotals(items: { bags: unknown; rate: unknown }[], discount: unknown) {
  let bags = 0;
  let subtotal = 0;
  for (const it of items) {
    const b = Number(it.bags);
    const r = toPaise(it.rate) ?? 0;
    if (Number.isInteger(b) && b > 0) {
      bags += b;
      subtotal += b * r;
    }
  }
  const disc = Math.min(Math.max(toPaise(discount) ?? 0, 0), subtotal);
  return { bags, subtotal: subtotal / 100, discount: disc / 100, total: (subtotal - disc) / 100 };
}

/* ------------------------------ credit ledger ------------------------------ */

const ymdOk = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Adds whole months to a YYYY-MM-DD date (31 Jan + 1 month → 28/29 Feb). */
export function addMonths(ymd: string, months: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

/** How a credit bill's monthly interest is worked out (chosen per bill; default in Bill settings). */
export const INTEREST_METHODS = [
  { value: "simple", label: "Monthly on the bill date (simple)", short: "simple", hint: "Every month on the bill's date, on the unpaid principal only." },
  { value: "compound", label: "Monthly on the bill date (compound)", short: "compound", hint: "Every month on the bill's date; unpaid interest also earns interest." },
  { value: "calendar", label: "On the 1st of every month", short: "from the 1st of each month", hint: "Charged on the 1st for the month gone; the bill's first month is counted by days." },
  { value: "daily", label: "Day-wise", short: "day-wise", hint: "For the exact days the money is unpaid (a month = 30 days)." },
] as const;
export type InterestMethod = (typeof INTEREST_METHODS)[number]["value"];
export const isInterestMethod = (v: unknown): v is InterestMethod => INTEREST_METHODS.some((m) => m.value === v);
export const interestMethodShort = (v: string) => INTEREST_METHODS.find((m) => m.value === v)?.short ?? "simple";

const daysBetween = (a: string, b: string) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 86400000));
const daysInMonth = (ymd: string) => {
  const [y, m] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
/** 1st of the month after the given date. */
const firstOfNextMonth = (ymd: string) => {
  const [y, m] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
};

/**
 * Credit ledger of one bill, rebuilt from the bill and its payments (so editing
 * a date, amount, rate or method simply recalculates everything).
 *
 * - The credit is the bill total minus what was paid at the counter.
 * - `ratePct`% per month, worked out by `method`:
 *   - simple:   on every monthly anniversary of the bill date, on the unpaid principal;
 *   - compound: same dates, on the unpaid principal + unpaid interest;
 *   - calendar: on the 1st of every month for the month gone, on the unpaid
 *               principal; the bill's first (part) month is counted by days;
 *   - daily:    for the exact days the principal was unpaid (month = 30 days),
 *               posted on each monthly anniversary, on each payment and up to today.
 * - A month's interest is due on its date: a payment made that day includes it
 *   (bill on 1 Jan, paid on 1 Feb at 2% → total + 2%).
 * - A payment first clears unpaid interest, then principal.
 */
export function creditLedger(input: {
  saleDate: string;
  total: number;
  initialPaid: number;
  ratePct: number;
  method?: string;
  payments: { id: number; paidOn: string; amount: number }[];
  asOf: string;
}): CreditSummary {
  const P = (v: number) => Math.round(v * 100);
  const method: InterestMethod = isInterestMethod(input.method) ? input.method : "simple";
  const total = P(input.total);
  const initial = Math.min(P(input.initialPaid), total);
  const rate = Math.max(0, input.ratePct || 0);
  const start = input.saleDate;
  let principal = total - initial;
  let interestDue = 0;
  let interestCharged = 0;
  let interestPaid = 0;
  let principalPaid = 0;
  let paymentsTotal = 0;
  const entries: LedgerEntry[] = [];
  const bal = () => (Math.max(principal, 0) + interestDue) / 100;

  entries.push({ date: start, kind: "bill", amount: total / 100, balance: total / 100 });
  if (initial > 0) entries.push({ date: start, kind: "counter", amount: initial / 100, balance: bal() });

  const valid = ymdOk(start);
  let k = 1;
  const chargeDate = (i: number) => (!valid ? "9999-12-31" : method === "calendar" ? addMonths(firstOfNextMonth(start), i - 1) : addMonths(start, i));
  let next = chargeDate(1);
  let accruedTo = start; // daily: interest counted up to this date

  const post = (date: string, paise: number) => {
    const amt = Math.round(paise);
    if (amt <= 0) return;
    interestDue += amt;
    interestCharged += amt;
    entries.push({ date, kind: "interest", amount: amt / 100, balance: bal() });
  };
  /** Daily method: interest for the days since the last posting. */
  const accrue = (to: string) => {
    if (method !== "daily" || to <= accruedTo) return;
    if (principal > 0 && rate > 0) post(to, (principal * rate * daysBetween(accruedTo, to)) / 100 / 30);
    accruedTo = to;
  };
  const charge = () => {
    if (principal > 0 && rate > 0) {
      if (method === "daily") accrue(next);
      else if (method === "compound") post(next, ((principal + interestDue) * rate) / 100);
      else if (method === "calendar" && k === 1) post(next, (((principal * rate) / 100) * daysBetween(start, next)) / daysInMonth(start));
      else post(next, (principal * rate) / 100);
    }
    k += 1;
    next = chargeDate(k);
  };
  const chargeUntil = (limit: string) => {
    // interest stops once the principal is cleared; cap at 50 years of months
    while (rate > 0 && principal > 0 && k < 600 && next <= limit) charge();
  };

  const pays = [...input.payments].sort((a, b) => (a.paidOn === b.paidOn ? a.id - b.id : a.paidOn < b.paidOn ? -1 : 1));
  for (const p of pays) {
    chargeUntil(p.paidOn);
    accrue(p.paidOn);
    const amt = P(p.amount);
    const toInterest = Math.min(amt, interestDue);
    const toPrincipal = amt - toInterest;
    interestDue -= toInterest;
    interestPaid += toInterest;
    principal -= toPrincipal;
    principalPaid += toPrincipal;
    paymentsTotal += amt;
    entries.push({ date: p.paidOn, kind: "payment", amount: amt / 100, toInterest: toInterest / 100, toPrincipal: toPrincipal / 100, paymentId: p.id, balance: bal() });
  }
  chargeUntil(input.asOf);
  accrue(input.asOf);

  return {
    credit: (total - initial) / 100,
    ratePct: rate,
    method,
    interestCharged: interestCharged / 100,
    interestPaid: interestPaid / 100,
    principalPaid: principalPaid / 100,
    paymentsTotal: paymentsTotal / 100,
    principalDue: Math.max(principal, 0) / 100,
    interestDue: interestDue / 100,
    outstanding: bal(),
    overpaid: Math.max(-principal, 0) / 100,
    nextInterestOn: rate > 0 && principal > 0 ? next : null,
    entries,

  };
}

/* ------------------------------ amount in words ------------------------------ */

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (r) parts.push(r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? ` ${ONES[r % 10]}` : ""}`);
  return parts.join(" ");
}

/** 12345.5 → "Rupees Twelve Thousand Three Hundred Forty Five and Fifty Paise Only" (Indian grouping). */
export function amountInWords(amount: number): string {
  const paise = Math.round(Math.abs(amount) * 100);
  let r = Math.floor(paise / 100);
  const p = paise % 100;
  if (r === 0 && p === 0) return "Rupees Zero Only";
  const parts: string[] = [];
  const crore = Math.floor(r / 10_000_000);
  r %= 10_000_000;
  const lakh = Math.floor(r / 100_000);
  r %= 100_000;
  const thousand = Math.floor(r / 1000);
  r %= 1000;
  if (crore) parts.push(`${crore >= 1000 ? amountInWords(crore).replace(/^Rupees | Only$/g, "") : below1000(crore)} Crore`);
  if (lakh) parts.push(`${below1000(lakh)} Lakh`);
  if (thousand) parts.push(`${below1000(thousand)} Thousand`);
  if (r) parts.push(below1000(r));
  const rupees = parts.join(" ");
  return `Rupees ${rupees || "Zero"}${p ? ` and ${below1000(p)} Paise` : ""} Only`;
}
