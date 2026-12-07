const path = require("path");
const fs = require("fs");
// Regenerates database/seed.sql from src/content/defaults. Run: npm run db:seed-sql
const root = path.join(__dirname, "..");
const jiti = require(path.join(root, "node_modules/jiti"))(__filename, { alias: { "@": path.join(root, "src") } });
const { DOCS, COLLECTIONS } = jiti(path.join(root, "src/content/registry.ts"));

const ESC = { "\\": "\\\\", "'": "\\'", "\n": "\\n", "\r": "\\r", "\0": "\\0" };
const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/[\\'\n\r\0]/g, (c) => ESC[c]) + "'");

let out = `-- Rupa Feeds — starter content (generated from src/content/defaults).
-- Run AFTER database/schema.sql. Safe to re-run: page documents are only
-- inserted if missing, and each list is only filled while its table is empty,
-- so it never overwrites content edited in the admin.

SET NAMES utf8mb4;
START TRANSACTION;

-- Page documents ---------------------------------------------------------
`;
for (const key of Object.keys(DOCS)) {
  out += `INSERT IGNORE INTO site_content (content_key, data, updated_by) VALUES (${q(key)}, ${q(JSON.stringify(DOCS[key].defaults))}, 'seed');\n`;
}
for (const name of Object.keys(COLLECTIONS)) {
  const def = COLLECTIONS[name];
  const table = def.table;
  const rows = def.defaults.map(
    (d, i) =>
      `SELECT ${q(def.slugKey ? String(d[def.slugKey]) : null)} AS slug, ${q(String(d[def.titleKey] ?? "").slice(0, 255))} AS title, ${q(JSON.stringify(d))} AS data, ${i + 1} AS sort_order, 1 AS is_active`
  );
  out += `\n-- ${def.label} (${rows.length})\n`;
  if (!rows.length) {
    out += `-- (no built-in entries)\n`;
    continue;
  }
  out += `INSERT INTO \`${table}\` (slug, title, data, sort_order, is_active)\nSELECT * FROM (\n  ${rows.join("\n  UNION ALL ")}\n) AS seed\nWHERE NOT EXISTS (SELECT 1 FROM \`${table}\`);\n`;
}
out += `\nCOMMIT;\n`;
fs.writeFileSync(path.join(root, "database/seed.sql"), out);
console.log("docs", Object.keys(DOCS).length, Object.entries(COLLECTIONS).map(([n, d]) => `${n}:${d.defaults.length}`).join(" "));
