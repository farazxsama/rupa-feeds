import "server-only";
import bcrypt from "bcryptjs";
import { execute, query, type RowDataPacket } from "../db";
import { ApiError } from "../api";

interface UserRow extends RowDataPacket {
  id: number;
  username: string;
  password_hash: string;
  created_at: Date;
  last_login_at: Date | null;
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,64}$/;

export function validateCredentials(username: unknown, password: unknown, { checkStrength = true } = {}) {
  const fields: Record<string, string> = {};
  const u = typeof username === "string" ? username.trim() : "";
  const p = typeof password === "string" ? password : "";
  if (!u) fields.username = "Enter a username.";
  else if (!USERNAME_RE.test(u)) fields.username = "Use 3–64 letters, numbers, dots, dashes or underscores.";
  if (!p) fields.password = "Enter a password.";
  else if (checkStrength) {
    const pw = passwordProblem(p);
    if (pw) fields.password = pw;
  }
  return { username: u, password: p, fields };
}

export function passwordProblem(p: string): string | null {
  if (p.length < 10) return "Use at least 10 characters.";
  if (p.length > 128) return "Use at most 128 characters.";
  if (!/[a-zA-Z]/.test(p) || !/\d/.test(p)) return "Use at least one letter and one number.";
  return null;
}

export async function countAdmins(): Promise<number> {
  const [r] = await query<RowDataPacket & { n: number }>("SELECT COUNT(*) AS n FROM admin_users");
  return Number(r.n);
}

export async function findAdmin(username: string) {
  const rows = await query<UserRow>("SELECT id, username, password_hash, created_at, last_login_at FROM admin_users WHERE username = ? LIMIT 1", [username]);
  return rows[0] ?? null;
}

export async function findAdminById(id: number) {
  const rows = await query<UserRow>("SELECT id, username, password_hash, created_at, last_login_at FROM admin_users WHERE id = ? LIMIT 1", [id]);
  return rows[0] ?? null;
}

// Compared against when the username doesn't exist, so timing doesn't reveal valid usernames.
let dummyHash: string | null = null;

export async function checkPassword(user: { password_hash: string } | null, password: string) {
  if (!user) {
    dummyHash ??= await bcrypt.hash("timing-equaliser", 12);
    await bcrypt.compare(password, dummyHash);
    return false;
  }
  return bcrypt.compare(password, user.password_hash);
}

export async function createAdmin(username: string, password: string) {
  const hash = await bcrypt.hash(password, 12);
  try {
    const res = await execute("INSERT INTO admin_users (username, password_hash) VALUES (?, ?)", [username, hash]);
    return res.insertId;
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new ApiError(409, "DUPLICATE", "That username is already taken.", { username: "That username is already taken." });
    }
    throw e;
  }
}

export async function setPassword(id: number, password: string) {
  const hash = await bcrypt.hash(password, 12);
  await execute("UPDATE admin_users SET password_hash = ? WHERE id = ?", [hash, id]);
}

export async function touchLogin(id: number) {
  await execute("UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [id]);
}

export async function listAdmins() {
  const rows = await query<UserRow>("SELECT id, username, created_at, last_login_at FROM admin_users ORDER BY id ASC");
  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    lastLoginAt: r.last_login_at instanceof Date ? r.last_login_at.toISOString() : null,
  }));
}

export async function deleteAdmin(id: number, currentId: number) {
  if (id === currentId) throw new ApiError(400, "SELF_DELETE", "You can't delete the account you are signed in with.");
  if ((await countAdmins()) <= 1) throw new ApiError(400, "LAST_ADMIN", "At least one admin account must remain.");
  const res = await execute("DELETE FROM admin_users WHERE id = ?", [id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "That admin account no longer exists.");
}
