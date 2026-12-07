import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { coerce } from "@/content/fields";
import { COLLECTIONS, DOCS } from "@/content/registry";
import type { AdminItem, CollectionMap, CollectionName, DocKey, DocMap } from "@/content/types";
import { fill, emptyObject } from "@/content/fields";
import { execute, isDbConfigured, query, transaction, DbNotConfiguredError, describeDbError, type RowDataPacket } from "../db";
import { CONTENT_TAG } from "../content";
import { ApiError, validationError } from "../api";

/** Purges cached content so the public site shows a change immediately. */
export function revalidateContent() {
  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
}

function requireDb() {
  if (!isDbConfigured()) throw new DbNotConfiguredError();
}

const parse = (s: string): unknown => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};

const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? String(d) : null);

/* -------------------------------- status -------------------------------- */

export type DbStatus =
  | { state: "not-configured"; message: string }
  | { state: "error"; code: string; message: string }
  | { state: "ready" };

export async function dbStatus(): Promise<DbStatus> {
  if (!isDbConfigured()) return { state: "not-configured", message: new DbNotConfiguredError().message };
  try {
    await query<RowDataPacket>("SELECT 1 FROM admin_users LIMIT 1");
    await query<RowDataPacket>("SELECT 1 FROM site_content LIMIT 1");
    return { state: "ready" };
  } catch (e) {
    const d = describeDbError(e);
    return { state: "error", code: d.code, message: d.message };
  }
}

/* ------------------------------- documents ------------------------------- */

interface DocRow extends RowDataPacket {
  data: string;
  updated_at: Date;
  updated_by: string | null;
}

export async function getDocAdmin<K extends DocKey>(key: K) {
  const def = DOCS[key];
  requireDb();
  const rows = await query<DocRow>("SELECT data, updated_at, updated_by FROM site_content WHERE content_key = ? LIMIT 1", [key]);
  const row = rows[0];
  return {
    data: row ? fill(def.fields, parse(row.data), def.defaults) : def.defaults,
    source: row ? ("database" as const) : ("default" as const),
    updatedAt: row ? iso(row.updated_at) : null,
    updatedBy: row?.updated_by ?? null,
  };
}

export async function saveDoc<K extends DocKey>(key: K, input: unknown, username: string): Promise<DocMap[K]> {
  const def = DOCS[key];
  const { value, errors } = coerce<DocMap[K]>(def.fields, input);
  if (Object.keys(errors).length) throw validationError(errors);
  requireDb();
  await execute(
    "INSERT INTO site_content (content_key, data, updated_by) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_by = VALUES(updated_by)",
    [key, JSON.stringify(value), username]
  );
  revalidateContent();
  return value;
}

export async function resetDoc(key: DocKey) {
  requireDb();
  await execute("DELETE FROM site_content WHERE content_key = ?", [key]);
  revalidateContent();
}

/* ------------------------------ collections ------------------------------ */

interface ItemRow extends RowDataPacket {
  id: number;
  data: string;
  sort_order: number;
  is_active: number;
  updated_at: Date;
}

const tableOf = (name: CollectionName) => `\`${COLLECTIONS[name].table}\``;

function toAdminItem<N extends CollectionName>(name: N, r: ItemRow): AdminItem<CollectionMap[N]> {
  const def = COLLECTIONS[name];
  return {
    id: r.id,
    data: fill(def.fields, parse(r.data), emptyObject(def.fields) as CollectionMap[N]),
    isActive: !!r.is_active,
    sortOrder: r.sort_order,
    updatedAt: iso(r.updated_at),
  };
}

export async function listItems<N extends CollectionName>(name: N) {
  requireDb();
  const rows = await query<ItemRow>(`SELECT id, data, sort_order, is_active, updated_at FROM ${tableOf(name)} ORDER BY sort_order ASC, id ASC`);
  return { items: rows.map((r) => toAdminItem(name, r)), defaults: rows.length === 0 ? COLLECTIONS[name].defaults : [] };
}

function validateItem<N extends CollectionName>(name: N, input: unknown) {
  const def = COLLECTIONS[name];
  const { value, errors } = coerce<CollectionMap[N]>(def.fields, input);
  if (Object.keys(errors).length) throw validationError(errors);
  const rec = value as Record<string, unknown>;
  const title = String(rec[def.titleKey] ?? "").slice(0, 255);
  const slug = def.slugKey ? String(rec[def.slugKey] ?? "") || null : null;
  return { value, title, slug };
}

function duplicateSlug(name: CollectionName, e: unknown): never {
  if ((e as { code?: string })?.code === "ER_DUP_ENTRY") {
    const key = COLLECTIONS[name].slugKey ?? "slug";
    throw new ApiError(409, "DUPLICATE", "Another entry already uses this URL slug.", { [key]: "This slug is already used by another entry." });
  }
  throw e;
}

export async function createItem<N extends CollectionName>(name: N, input: unknown, isActive = true) {
  const { value, title, slug } = validateItem(name, input);
  requireDb();
  try {
    const res = await execute(
      `INSERT INTO ${tableOf(name)} (slug, title, data, sort_order, is_active) SELECT ?, ?, ?, COALESCE(MAX(sort_order), 0) + 1, ? FROM ${tableOf(name)}`,
      [slug, title, JSON.stringify(value), isActive ? 1 : 0]
    );
    revalidateContent();
    return res.insertId;
  } catch (e) {
    duplicateSlug(name, e);
  }
}

export async function updateItem<N extends CollectionName>(name: N, id: number, input: unknown, isActive?: boolean) {
  const { value, title, slug } = validateItem(name, input);
  requireDb();
  try {
    const res = await execute(
      `UPDATE ${tableOf(name)} SET slug = ?, title = ?, data = ?${isActive === undefined ? "" : ", is_active = ?"} WHERE id = ?`,
      isActive === undefined ? [slug, title, JSON.stringify(value), id] : [slug, title, JSON.stringify(value), isActive ? 1 : 0, id]
    );
    if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", `This ${COLLECTIONS[name].singular} no longer exists. It may have been deleted.`);
    revalidateContent();
  } catch (e) {
    if (e instanceof ApiError) throw e;
    duplicateSlug(name, e);
  }
}

export async function setItemActive(name: CollectionName, id: number, isActive: boolean) {
  requireDb();
  const res = await execute(`UPDATE ${tableOf(name)} SET is_active = ? WHERE id = ?`, [isActive ? 1 : 0, id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", `This ${COLLECTIONS[name].singular} no longer exists.`);
  revalidateContent();
}

export async function deleteItem(name: CollectionName, id: number) {
  requireDb();
  const res = await execute(`DELETE FROM ${tableOf(name)} WHERE id = ?`, [id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", `This ${COLLECTIONS[name].singular} was already deleted.`);
  revalidateContent();
}

export async function reorderItems(name: CollectionName, ids: number[]) {
  requireDb();
  await transaction(async (tx) => {
    for (let i = 0; i < ids.length; i++) await tx.execute(`UPDATE ${tableOf(name)} SET sort_order = ? WHERE id = ?`, [i + 1, ids[i]]);
  });
  revalidateContent();
}

/** Copies the built-in entries into an empty table so they can be edited. */
export async function importDefaults(name: CollectionName) {
  requireDb();
  const def = COLLECTIONS[name];
  const [{ n }] = await query<RowDataPacket & { n: number }>(`SELECT COUNT(*) AS n FROM ${tableOf(name)}`);
  if (Number(n) > 0) throw new ApiError(409, "NOT_EMPTY", `${def.label} already has entries; defaults were not imported.`);
  await transaction(async (tx) => {
    for (let i = 0; i < def.defaults.length; i++) {
      const d = def.defaults[i] as Record<string, unknown>;
      await tx.execute(`INSERT INTO ${tableOf(name)} (slug, title, data, sort_order, is_active) VALUES (?, ?, ?, ?, 1)`, [
        def.slugKey ? String(d[def.slugKey]) : null,
        String(d[def.titleKey] ?? "").slice(0, 255),
        JSON.stringify(d),
        i + 1,
      ]);
    }
  });
  revalidateContent();
  return def.defaults.length;
}

/* ------------------------------- dashboard ------------------------------- */

export async function dashboardStats() {
  requireDb();
  const counts = await Promise.all(
    (Object.keys(COLLECTIONS) as CollectionName[]).map(async (name) => {
      const [r] = await query<RowDataPacket & { total: number; active: number }>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(is_active), 0) AS active FROM ${tableOf(name)}`
      );
      const total = Number(r.total);
      return { name, label: COLLECTIONS[name].label, total, active: Number(r.active), usingDefaults: total === 0, defaultCount: COLLECTIONS[name].defaults.length };
    })
  );
  const docs = await query<RowDataPacket & { content_key: string; updated_at: Date; updated_by: string | null }>(
    "SELECT content_key, updated_at, updated_by FROM site_content ORDER BY updated_at DESC"
  );
  const [inq] = await query<RowDataPacket & { total: number; unread: number }>(
    "SELECT COUNT(*) AS total, COALESCE(SUM(is_read = 0), 0) AS unread FROM contact_inquiries"
  );
  const recent = await query<RowDataPacket>(
    "SELECT id, first_name, last_name, email, subject, is_read, created_at FROM contact_inquiries ORDER BY created_at DESC LIMIT 5"
  );
  const [media] = await query<RowDataPacket & { n: number }>("SELECT COUNT(*) AS n FROM media");
  return {
    collections: counts,
    docs: docs.map((d) => ({ key: d.content_key, updatedAt: iso(d.updated_at), updatedBy: d.updated_by })),
    inquiries: {
      total: Number(inq.total),
      unread: Number(inq.unread),
      recent: recent.map((r) => ({
        id: r.id as number,
        name: `${r.first_name} ${r.last_name}`.trim(),
        email: r.email as string,
        subject: r.subject as string,
        isRead: !!r.is_read,
        createdAt: iso(r.created_at),
      })),
    },
    media: Number(media.n),
  };
}
