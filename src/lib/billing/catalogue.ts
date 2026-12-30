import "server-only";
import { execute, query, isDbConfigured, DbNotConfiguredError, type RowDataPacket } from "../db";
import { ApiError } from "../api";
import type { AppUser } from "../admin/users";
import { readScope, todayYmd } from "./repo";
import { feedName, toPaise, type FeedProduct, type StockMove } from "./shared";

/**
 * Feed types (the counter's catalogue) and stock per branch.
 * Stock in hand = stock received / corrected (stock_moves) − bags sold on
 * bills (sale_items.product_id). Stock tracking of a feed at a branch starts
 * with its first stock entry: bills created before that aren't taken out
 * (they were sold from stock nobody had entered). Because sales are counted
 * live, editing or deleting a bill puts the bags back automatically.
 */

function requireDb() {
  if (!isDbConfigured()) throw new DbNotConfiguredError();
}

function requireSuper(user: AppUser) {
  if (user.role !== "super_admin") throw new ApiError(403, "FORBIDDEN", "Only the super admin can change feed types and stock.");
}

const n = (v: unknown) => Number(v ?? 0) || 0;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : typeof v === "number" ? String(v) : "");

type ProductRow = RowDataPacket & { id: number; category: string; type_name: string; bag_size_kg: string | null; rate: string; is_active: number; sort_order: number };
type QtyRow = RowDataPacket & { branch_id: number; product_id: number; q: string };

/** Stock in hand per product → branch. */
async function stockMap(branch: number | null): Promise<Map<number, Record<number, number>>> {
  const where = branch ? " WHERE branch_id = ?" : "";
  const swhere = branch ? " AND s.branch_id = ?" : "";
  const p = branch ? [branch] : [];
  const [moves, sold] = await Promise.all([
    query<QtyRow>(`SELECT branch_id, product_id, SUM(qty) AS q FROM stock_moves${where} GROUP BY branch_id, product_id`, p),
    query<QtyRow>(
      `SELECT s.branch_id, i.product_id, SUM(i.bags) AS q
       FROM sale_items i
       JOIN sales s ON s.id = i.sale_id
       JOIN (SELECT branch_id, product_id, MIN(created_at) AS since FROM stock_moves${where} GROUP BY branch_id, product_id) f
         ON f.branch_id = s.branch_id AND f.product_id = i.product_id
       WHERE s.created_at >= f.since${swhere} GROUP BY s.branch_id, i.product_id`,
      branch ? [branch, branch] : []
    ),
  ]);
  const map = new Map<number, Record<number, number>>();
  const add = (r: QtyRow, sign: number) => {
    const m = map.get(r.product_id) ?? {};
    m[r.branch_id] = (m[r.branch_id] ?? 0) + sign * n(r.q);
    map.set(r.product_id, m);
  };
  moves.forEach((r) => add(r, 1));
  sold.forEach((r) => add(r, -1));
  return map;
}

/** Feed types with stock. Staff only see their own branch's stock. */
export async function listCatalogue(user: AppUser, opts: { includeInactive?: boolean } = {}): Promise<FeedProduct[]> {
  requireDb();
  const scope = user.role === "staff" ? readScope(user) : null;
  const [rows, stock] = await Promise.all([
    query<ProductRow>(`SELECT * FROM billing_products ${opts.includeInactive ? "" : "WHERE is_active = 1"} ORDER BY sort_order, category, type_name, id`),
    stockMap(scope),
  ]);
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    typeName: r.type_name,
    name: feedName(r.category, r.type_name),
    bagSizeKg: r.bag_size_kg === null ? null : n(r.bag_size_kg),
    rate: n(r.rate),
    isActive: !!r.is_active,
    sortOrder: r.sort_order,
    stock: stock.get(r.id) ?? {},
  }));
}

function validateProduct(body: Record<string, unknown>) {
  const fields: Record<string, string> = {};
  const category = str(body.category, 60);
  const typeName = str(body.typeName, 80);
  const sizeRaw = body.bagSizeKg;
  const size = sizeRaw === "" || sizeRaw === null || sizeRaw === undefined ? null : Number(sizeRaw);
  const rate = toPaise(body.rate) ?? 0;
  if (!category) fields.category = "Choose or type the feed (e.g. Floating feed).";
  if (!typeName) fields.typeName = "Enter the type name (e.g. 2 mm Starter).";
  if (size !== null && (!Number.isFinite(size) || size <= 0 || size > 1000)) fields.bagSizeKg = "Bag size must be between 0 and 1000 kg.";
  if (rate < 0 || rate > 1_000_000_00) fields.rate = "Enter a valid rate.";
  if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", Object.keys(fields).length === 1 ? Object.values(fields)[0] : "Please fix the highlighted fields.", fields);
  return { category, typeName, size: size === null ? null : Math.round(size * 100) / 100, rate: rate / 100, isActive: body.isActive === false ? 0 : 1, sortOrder: Math.round(n(body.sortOrder)) };
}

const dup = (e: unknown) => {
  if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
    return new ApiError(409, "DUPLICATE", "This feed type already exists.", { typeName: "This feed already has a type with this name." });
  }
  return e;
};

export async function createProduct(user: AppUser, body: Record<string, unknown>) {
  requireDb();
  requireSuper(user);
  const v = validateProduct(body);
  try {
    const res = await execute("INSERT INTO billing_products (category, type_name, bag_size_kg, rate, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)", [
      v.category,
      v.typeName,
      v.size,
      v.rate,
      v.isActive,
      v.sortOrder,
    ]);
    return res.insertId;
  } catch (e) {
    throw dup(e);
  }
}

export async function updateProduct(user: AppUser, id: number, body: Record<string, unknown>) {
  requireDb();
  requireSuper(user);
  const v = validateProduct(body);
  try {
    const res = await execute("UPDATE billing_products SET category = ?, type_name = ?, bag_size_kg = ?, rate = ?, is_active = ?, sort_order = ? WHERE id = ?", [
      v.category,
      v.typeName,
      v.size,
      v.rate,
      v.isActive,
      v.sortOrder,
      id,
    ]);
    if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "That feed type no longer exists.");
  } catch (e) {
    throw dup(e);
  }
}

export async function deleteProduct(user: AppUser, id: number) {
  requireDb();
  requireSuper(user);
  try {
    const res = await execute("DELETE FROM billing_products WHERE id = ?", [id]);
    if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "That feed type no longer exists.");
  } catch (e) {
    const code = (e as { code?: string }).code ?? "";
    if (code.startsWith("ER_ROW_IS_REFERENCED")) {
      throw new ApiError(409, "IN_USE", "This feed type has stock entries or bills, so it can't be deleted. Switch it off instead to hide it from the counter.");
    }
    throw e;
  }
}

/**
 * Stock received (`in`, adds `qty` bags) or, super admin only, a stock count
 * (`count`, sets the stock in hand to `qty` by recording the difference).
 * Branch staff can add stock received at their own branch.
 */
export async function addStock(user: AppUser, body: Record<string, unknown>) {
  requireDb();
  const fields: Record<string, string> = {};
  const isStaff = user.role === "staff";
  const branchId = isStaff ? (readScope(user) as number) : Number(body.branchId);
  const productId = Number(body.productId);
  const qty = Number(body.qty);
  const kind = body.kind === "count" ? "count" : "in";
  if (isStaff && kind === "count") throw new ApiError(403, "FORBIDDEN", "Only the super admin can correct a stock count. Add the bags received instead.");
  const movedOn = str(body.movedOn, 10) || todayYmd();
  if (!Number.isInteger(branchId) || branchId <= 0) fields.branchId = "Choose the branch.";
  if (!Number.isInteger(productId) || productId <= 0) fields.productId = "Choose the feed type.";
  if (!Number.isInteger(qty) || (kind === "in" ? qty <= 0 : qty < 0) || qty > 1_000_000) {
    fields.qty = kind === "in" ? "Enter the number of bags received (a whole number)." : "Enter the number of bags counted (a whole number).";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(movedOn) || movedOn > todayYmd()) fields.movedOn = "Choose a date that isn't in the future.";
  if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", Object.keys(fields).length === 1 ? Object.values(fields)[0] : "Please fix the highlighted fields.", fields);

  const [b] = await query<RowDataPacket>("SELECT id FROM branches WHERE id = ? LIMIT 1", [branchId]);
  if (!b) throw new ApiError(422, "VALIDATION", "That branch no longer exists.", { branchId: "That branch no longer exists." });
  const [p] = await query<RowDataPacket>("SELECT id FROM billing_products WHERE id = ? LIMIT 1", [productId]);
  if (!p) throw new ApiError(422, "VALIDATION", "That feed type no longer exists.", { productId: "That feed type no longer exists." });

  let delta = qty;
  if (kind === "count") {
    const current = (await stockMap(branchId)).get(productId)?.[branchId] ?? 0;
    delta = qty - current;
    if (delta === 0) return;
  }
  await execute("INSERT INTO stock_moves (branch_id, product_id, qty, kind, note, moved_on, created_by_name) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    branchId,
    productId,
    delta,
    kind === "count" ? "adjust" : "in",
    str(body.note, 255),
    movedOn,
    user.name,
  ]);
}

type MoveRow = RowDataPacket & {
  id: number;
  branch_id: number;
  branch_name: string | null;
  product_id: number;
  category: string;
  type_name: string;
  qty: number;
  kind: string;
  note: string;
  moved_ymd: string;
  created_by_name: string;
};

/** Latest stock entries (staff: their branch only). */
export async function listMoves(user: AppUser, branch?: string): Promise<StockMove[]> {
  requireDb();
  const scope = readScope(user, branch);
  const rows = await query<MoveRow>(
    `SELECT m.id, m.branch_id, b.title AS branch_name, m.product_id, p.category, p.type_name, m.qty, m.kind, m.note,
       DATE_FORMAT(m.moved_on, '%Y-%m-%d') AS moved_ymd, m.created_by_name
     FROM stock_moves m JOIN billing_products p ON p.id = m.product_id LEFT JOIN branches b ON b.id = m.branch_id
     ${scope ? "WHERE m.branch_id = ?" : ""} ORDER BY m.moved_on DESC, m.id DESC LIMIT 60`,
    scope ? [scope] : []
  );
  return rows.map((r) => ({
    id: r.id,
    branchId: r.branch_id,
    branchName: r.branch_name ?? `Branch ${r.branch_id}`,
    productId: r.product_id,
    productName: feedName(r.category, r.type_name),
    qty: n(r.qty),
    kind: r.kind === "adjust" ? "adjust" : "in",
    note: r.note,
    movedOn: r.moved_ymd,
    createdByName: r.created_by_name,
  }));
}

/** Super admin: remove a wrong stock entry. */
export async function deleteMove(user: AppUser, id: number) {
  requireDb();
  requireSuper(user);
  const res = await execute("DELETE FROM stock_moves WHERE id = ?", [id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "That stock entry no longer exists.");
}
