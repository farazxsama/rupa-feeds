import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { emptyObject, fill } from "@/content/fields";
import { COLLECTIONS, DOCS } from "@/content/registry";
import type { CollectionMap, CollectionName, DocKey, DocMap, Item, Product } from "@/content/types";
import { isDbConfigured, query, type RowDataPacket } from "./db";

/**
 * PUBLIC CONTENT GETTERS
 * ------------------------------------------------------------------
 * Pages call these. Each returns database content when available and the
 * built-in defaults otherwise (no database configured, tables not imported
 * yet, or the database is down) — the site never breaks because of the CMS.
 *
 * Results are cached under the "content" tag; admin saves call
 * `revalidateContent()` (lib/admin/revalidate.ts) so changes show at once.
 * Failures are thrown inside the cached function so a fallback is never cached.
 */

export const CONTENT_TAG = "content";

interface DocRow extends RowDataPacket {
  data: string;
}
interface ItemRow extends RowDataPacket {
  id: number;
  data: string;
  is_active: number;
}

const parse = (s: string): unknown => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};

const warned = new Set<string>();
function warn(what: string, e: unknown) {
  const msg = `[content] ${what}: using built-in defaults (${(e as Error)?.message ?? e})`;
  if (warned.has(msg)) return;
  warned.add(msg);
  console.error(msg);
}

const loadDoc = unstable_cache(
  async (key: DocKey): Promise<unknown> => {
    const rows = await query<DocRow>("SELECT data FROM site_content WHERE content_key = ? LIMIT 1", [key]);
    return rows[0] ? parse(rows[0].data) : null;
  },
  ["doc"],
  { tags: [CONTENT_TAG], revalidate: 3600 }
);

const loadItems = unstable_cache(
  async (table: string): Promise<{ id: number; data: unknown; active: boolean }[]> => {
    const rows = await query<ItemRow>(`SELECT id, data, is_active FROM \`${table}\` ORDER BY sort_order ASC, id ASC`);
    return rows.map((r) => ({ id: r.id, data: parse(r.data), active: !!r.is_active }));
  },
  ["items"],
  { tags: [CONTENT_TAG], revalidate: 3600 }
);

export const getDoc = cache(async <K extends DocKey>(key: K): Promise<DocMap[K]> => {
  const def = DOCS[key];
  if (!isDbConfigured()) return def.defaults;
  try {
    const stored = await loadDoc(key);
    return stored ? fill(def.fields, stored, def.defaults) : def.defaults;
  } catch (e) {
    warn(`document "${key}"`, e);
    return def.defaults;
  }
});

/** Active entries in display order. An empty table means "not set up yet" → defaults. */
export const getCollection = cache(async <N extends CollectionName>(name: N): Promise<Item<CollectionMap[N]>[]> => {
  const def = COLLECTIONS[name];
  const fallback = () => def.defaults.map((d, i) => ({ ...d, id: `default-${i + 1}` }));
  if (!isDbConfigured()) return fallback();
  try {
    const rows = await loadItems(def.table);
    if (rows.length === 0) return fallback();
    const blank = emptyObject(def.fields) as CollectionMap[N];
    return rows.filter((r) => r.active).map((r) => ({ ...fill(def.fields, r.data, blank), id: String(r.id) }));
  } catch (e) {
    warn(`collection "${name}"`, e);
    return fallback();
  }
});

export const getProducts = () => getCollection("products");

export async function getProductBySlug(slug: string): Promise<Item<Product> | null> {
  const list = await getProducts();
  return list.find((p) => p.slug === slug) ?? null;
}

/** Everything the shared header / footer / floating buttons need. */
export const getLayoutData = cache(async () => {
  const [settings, products] = await Promise.all([getDoc("settings"), getProducts()]);
  return { settings, products: products.map((p) => ({ label: p.name, href: `/products/${p.slug}` })) };
});
