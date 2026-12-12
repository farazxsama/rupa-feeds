import "server-only";
import mysql, { type Pool, type PoolOptions, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

/**
 * MySQL / MariaDB connection (Hostinger hPanel → Databases → phpMyAdmin).
 *
 * Configure either DATABASE_URL (mysql://user:pass@host:3306/dbname) or the
 * separate DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME variables.
 * While nothing is configured the public site renders the built-in default
 * content (src/content/defaults.ts) and the admin shows a "database not
 * connected" notice instead of failing.
 */

export class DbNotConfiguredError extends Error {
  constructor() {
    super("The database is not configured. Set DB_HOST, DB_USER, DB_PASSWORD and DB_NAME (or DATABASE_URL).");
    this.name = "DbNotConfiguredError";
  }
}

function readConfig(): PoolOptions | null {
  const url = process.env.DATABASE_URL?.trim();
  if (url && /^mysql:\/\//i.test(url)) return { uri: url };
  const host = process.env.DB_HOST?.trim();
  const user = process.env.DB_USER?.trim();
  const database = process.env.DB_NAME?.trim();
  if (!host || !user || !database) return null;
  return {
    host,
    port: Number(process.env.DB_PORT) || 3306,
    user,
    password: process.env.DB_PASSWORD ?? "",
    database,
  };
}

export function isDbConfigured(): boolean {
  return readConfig() !== null;
}

// One pool per server process (kept on globalThis so dev hot-reloads don't leak connections).
const g = globalThis as unknown as { __rupaPool?: Pool };

function pool(): Pool {
  if (g.__rupaPool) return g.__rupaPool;
  const cfg = readConfig();
  if (!cfg) throw new DbNotConfiguredError();
  g.__rupaPool = mysql.createPool({
    ...cfg,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_SIZE) || 5,
    connectTimeout: 5000,
    charset: "utf8mb4",
    dateStrings: false,
    timezone: "Z",
  });
  return g.__rupaPool;
}

type Param = string | number | boolean | null | Date;

export async function query<T extends RowDataPacket>(sql: string, params: Param[] = []): Promise<T[]> {
  const [rows] = await pool().query<T[]>(sql, params);
  return rows;
}

export async function execute(sql: string, params: Param[] = []): Promise<ResultSetHeader> {
  const [res] = await pool().execute<ResultSetHeader>(sql, params);
  return res;
}

export type Tx = {
  execute: (sql: string, params?: Param[]) => Promise<ResultSetHeader>;
  query: <T extends RowDataPacket>(sql: string, params?: Param[]) => Promise<T[]>;
};

/** Runs `fn` inside a transaction on one connection. */
export async function transaction<T>(fn: (conn: Tx) => Promise<T>): Promise<T> {
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn({
      execute: async (sql, params = []) => (await conn.execute<ResultSetHeader>(sql, params))[0],
      query: async <R extends RowDataPacket>(sql: string, params: Param[] = []) => (await conn.query<R[]>(sql, params))[0],
    });
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}

/** Short, user-facing explanation for a database failure (details go to the server log). */
export function describeDbError(e: unknown): { code: string; message: string; status: number } {
  if (e instanceof DbNotConfiguredError) {
    return { code: "DB_NOT_CONFIGURED", message: e.message, status: 503 };
  }
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "ER_DUP_ENTRY":
      return { code: "DUPLICATE", message: "An entry with the same unique value already exists.", status: 409 };
    case "ER_NO_SUCH_TABLE":
      return {
        code: "DB_SCHEMA_MISSING",
        message:
          "Database tables are missing. Import database/schema.sql in phpMyAdmin (or, for a database created before December 2026, database/upgrade-2026-12-billing.sql).",
        status: 503,
      };
    case "ER_BAD_FIELD_ERROR":
      return {
        code: "DB_SCHEMA_OUTDATED",
        message: "The database needs an update: import database/upgrade-2026-12-billing.sql in phpMyAdmin.",
        status: 503,
      };
    case "ER_ROW_IS_REFERENCED":
    case "ER_ROW_IS_REFERENCED_2":
      return { code: "IN_USE", message: "This entry is still used elsewhere (for example by bills), so it can't be deleted.", status: 409 };
    case "ER_NO_REFERENCED_ROW":
    case "ER_NO_REFERENCED_ROW_2":
      return { code: "MISSING_REFERENCE", message: "The selected branch or customer no longer exists. Reload the page and try again.", status: 409 };
    case "ER_ACCESS_DENIED_ERROR":
    case "ER_DBACCESS_DENIED_ERROR":
      return { code: "DB_ACCESS_DENIED", message: "The database rejected the username or password.", status: 503 };
    case "ER_BAD_DB_ERROR":
      return { code: "DB_NOT_FOUND", message: "The configured database name does not exist.", status: 503 };
    case "ECONNREFUSED":
    case "ETIMEDOUT":
    case "ENOTFOUND":
    case "PROTOCOL_CONNECTION_LOST":
      return { code: "DB_UNREACHABLE", message: "Could not reach the database server. Check DB_HOST and that remote access is allowed.", status: 503 };
    case "ER_DATA_TOO_LONG":
      return { code: "TOO_LONG", message: "One of the values is too long to be saved.", status: 400 };
    default:
      return {
        code: "DB_ERROR",
        message: `A database error occurred${code ? ` (${code})` : ""}. Please try again; if it keeps happening, send this message to your developer.`,
        status: 500,
      };
  }
}

export type { RowDataPacket };
