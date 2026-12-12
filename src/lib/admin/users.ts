import "server-only";
import bcrypt from "bcryptjs";
import { execute, query, type RowDataPacket } from "../db";
import { ApiError } from "../api";
import { isRole, type Role } from "../authToken";

interface UserRow extends RowDataPacket {
  id: number;
  username: string;
  password_hash: string;
  full_name: string;
  role: string;
  branch_id: number | null;
  is_active: number;
  created_at: Date;
  last_login_at: Date | null;
  branch_title?: string | null;
}

/** The signed-in person, as re-read from the database on every request. */
export type AppUser = {
  id: number;
  /** Same as id, as a string (kept for older call sites). */
  sub: string;
  username: string;
  name: string;
  role: Role;
  branchId: number | null;
  branchName: string | null;
};

export type UserSummary = AppUser & { isActive: boolean; createdAt: string; lastLoginAt: string | null };

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,64}$/;
const COLS = "u.id, u.username, u.password_hash, u.full_name, u.role, u.branch_id, u.is_active, u.created_at, u.last_login_at, b.title AS branch_title";
const FROM = "FROM admin_users u LEFT JOIN branches b ON b.id = u.branch_id";

const iso = (d: Date | null | undefined) => (d instanceof Date ? d.toISOString() : d ? String(d) : null);

function toUser(r: UserRow): UserSummary {
  const role: Role = isRole(r.role) ? r.role : "staff";
  return {
    id: r.id,
    sub: String(r.id),
    username: r.username,
    name: r.full_name || r.username,
    role,
    branchId: r.branch_id ?? null,
    branchName: r.branch_title ?? null,
    isActive: !!r.is_active,
    createdAt: iso(r.created_at) ?? "",
    lastLoginAt: iso(r.last_login_at),
  };
}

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

async function countActiveSuperAdmins(exceptId?: number): Promise<number> {
  const [r] = await query<RowDataPacket & { n: number }>(
    "SELECT COUNT(*) AS n FROM admin_users WHERE role = 'super_admin' AND is_active = 1 AND id <> ?",
    [exceptId ?? 0]
  );
  return Number(r.n);
}

export async function findAdmin(username: string) {
  const rows = await query<UserRow>(`SELECT ${COLS} ${FROM} WHERE u.username = ? LIMIT 1`, [username]);
  return rows[0] ?? null;
}

export async function findAdminById(id: number) {
  const rows = await query<UserRow>(`SELECT ${COLS} ${FROM} WHERE u.id = ? LIMIT 1`, [id]);
  return rows[0] ?? null;
}

/** Active user for a session, or null if the account was deleted or disabled. */
export async function loadSessionUser(id: number): Promise<AppUser | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const row = await findAdminById(id);
  if (!row || !row.is_active) return null;
  const { isActive: _a, createdAt: _c, lastLoginAt: _l, ...user } = toUser(row);
  return user;
}

export function rowRole(r: UserRow): Role {
  return isRole(r.role) ? r.role : "staff";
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

async function branchExists(id: number) {
  const rows = await query<RowDataPacket>("SELECT id FROM branches WHERE id = ? LIMIT 1", [id]);
  return rows.length > 0;
}

export type UserInput = { username: string; password?: string; fullName: string; role: Role; branchId: number | null; isActive: boolean };

/** Validates the user form shared by "add user" and "edit user". */
export async function parseUserInput(body: Record<string, unknown>, { creating }: { creating: boolean }): Promise<UserInput> {
  const fields: Record<string, string> = {};
  const { username, password, fields: cred } = validateCredentials(body.username, body.password, { checkStrength: true });
  if (creating) Object.assign(fields, cred);
  else if (cred.username) fields.username = cred.username;
  if (!creating && password) {
    const pw = passwordProblem(password);
    if (pw) fields.password = pw;
  }
  if ((creating || password) && body.confirm !== undefined && body.confirm !== body.password) fields.confirm = "The passwords don't match.";

  const fullName = typeof body.fullName === "string" ? body.fullName.trim().slice(0, 100) : "";
  if (!fullName) fields.fullName = "Enter the person's name (shown on bills).";
  const role = isRole(body.role) ? body.role : null;
  if (!role) fields.role = "Choose a role.";

  let branchId: number | null = null;
  if (role === "staff") {
    const n = Number(body.branchId);
    if (!Number.isInteger(n) || n <= 0) fields.branchId = "Choose the branch this person works at.";
    else if (!(await branchExists(n))) fields.branchId = "That branch no longer exists. Reload and pick another.";
    else branchId = n;
  }
  if (Object.keys(fields).length) {
    throw new ApiError(422, "VALIDATION", Object.keys(fields).length === 1 ? Object.values(fields)[0] : "Please fix the highlighted fields.", fields);
  }
  return { username, password: password || undefined, fullName, role: role!, branchId, isActive: body.isActive === undefined ? true : !!body.isActive };
}

export async function createAdmin(username: string, password: string, extra: Partial<Omit<UserInput, "username" | "password">> = {}) {
  const hash = await bcrypt.hash(password, 12);
  try {
    const res = await execute("INSERT INTO admin_users (username, password_hash, full_name, role, branch_id, is_active) VALUES (?, ?, ?, ?, ?, ?)", [
      username,
      hash,
      extra.fullName ?? "",
      extra.role ?? "super_admin",
      extra.role === "staff" ? (extra.branchId ?? null) : null,
      extra.isActive === false ? 0 : 1,
    ]);
    return res.insertId;
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new ApiError(409, "DUPLICATE", "That username is already taken.", { username: "That username is already taken." });
    }
    throw e;
  }
}

export async function updateUser(id: number, input: UserInput, currentId: number) {
  const existing = await findAdminById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "That user no longer exists.");
  if (id === currentId) {
    if (input.role !== "super_admin") throw new ApiError(400, "SELF_DEMOTE", "You can't remove your own super admin role.", { role: "You can't remove your own super admin role." });
    if (!input.isActive) throw new ApiError(400, "SELF_DISABLE", "You can't disable the account you are signed in with.");
  }
  const losingSuper = rowRole(existing) === "super_admin" && !!existing.is_active && (input.role !== "super_admin" || !input.isActive);
  if (losingSuper && (await countActiveSuperAdmins(id)) === 0) {
    throw new ApiError(400, "LAST_SUPER_ADMIN", "At least one active super admin must remain.");
  }
  try {
    await execute("UPDATE admin_users SET username = ?, full_name = ?, role = ?, branch_id = ?, is_active = ? WHERE id = ?", [
      input.username,
      input.fullName,
      input.role,
      input.role === "staff" ? input.branchId : null,
      input.isActive ? 1 : 0,
      id,
    ]);
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new ApiError(409, "DUPLICATE", "That username is already taken.", { username: "That username is already taken." });
    }
    throw e;
  }
  if (input.password) await setPassword(id, input.password);
}

export async function setPassword(id: number, password: string) {
  const hash = await bcrypt.hash(password, 12);
  await execute("UPDATE admin_users SET password_hash = ? WHERE id = ?", [hash, id]);
}

export async function touchLogin(id: number) {
  await execute("UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [id]);
}

export async function listAdmins(): Promise<UserSummary[]> {
  const rows = await query<UserRow>(`SELECT ${COLS} ${FROM} ORDER BY (u.role = 'super_admin') DESC, u.is_active DESC, u.full_name, u.username`);
  return rows.map(toUser);
}

export async function deleteAdmin(id: number, currentId: number) {
  if (id === currentId) throw new ApiError(400, "SELF_DELETE", "You can't delete the account you are signed in with.");
  const existing = await findAdminById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "That user no longer exists.");
  if (rowRole(existing) === "super_admin" && existing.is_active && (await countActiveSuperAdmins(id)) === 0) {
    throw new ApiError(400, "LAST_SUPER_ADMIN", "At least one active super admin must remain.");
  }
  await execute("DELETE FROM admin_users WHERE id = ?", [id]);
}
