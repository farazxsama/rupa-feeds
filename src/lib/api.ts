import "server-only";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { describeDbError } from "./db";
import { SESSION_COOKIE, verifySession } from "./authToken";
import { loadSessionUser, type AppUser } from "./admin/users";
import type { FieldErrors } from "@/content/fields";

/**
 * API RESPONSE CONVENTION
 *   success: { ok: true,  data }
 *   failure: { ok: false, error: { code, message, fields? } }
 * `message` is always safe to show to the admin; `fields` maps a field path
 * (e.g. "hero.title", "items.2.name") to its problem.
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: FieldErrors
  ) {
    super(message);
  }
}

export const ok = <T>(data: T, status = 200) => NextResponse.json({ ok: true, data }, { status, headers: { "Cache-Control": "no-store" } });

export const fail = (status: number, code: string, message: string, fields?: FieldErrors) =>
  NextResponse.json({ ok: false, error: { code, message, ...(fields ? { fields } : {}) } }, { status, headers: { "Cache-Control": "no-store" } });

export const validationError = (fields: FieldErrors) => {
  const n = Object.keys(fields).length;
  return new ApiError(422, "VALIDATION", n === 1 ? Object.values(fields)[0] : `Please fix the ${n} highlighted fields.`, fields);
};

/** Turns any thrown value into a JSON error response. */
export function handleError(e: unknown, context: string) {
  if (e instanceof ApiError) return fail(e.status, e.code, e.message, e.fields);
  const db = describeDbError(e);
  const isDbFailure = db.code !== "DB_ERROR" || typeof (e as { sqlMessage?: unknown })?.sqlMessage === "string";
  if (db.status >= 500) console.error(`[api] ${context}:`, e);
  if (isDbFailure) return fail(db.status, db.code, db.message);
  return fail(500, "INTERNAL", "Something went wrong on the server. Please try again.");
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new ApiError(400, "BAD_JSON", "The request body must be a JSON object.");
  }
}

/**
 * Returns the signed-in, active user (re-read from the database so disabled
 * accounts and role changes apply immediately) or throws 401.
 */
export async function requireUser(): Promise<AppUser> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = await verifySession(token);
  if (!s) throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Please sign in again.");
  const user = await loadSessionUser(Number(s.sub));
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Your account was removed or disabled. Please contact the super admin.");
  return user;
}

/** Website content, media, messages and user management: super admins only. */
export async function requireAdmin(): Promise<AppUser> {
  const user = await requireUser();
  if (user.role !== "super_admin") throw new ApiError(403, "FORBIDDEN", "Only the super admin can do this.");
  return user;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export const parseId = (raw: string): number => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "BAD_ID", "Invalid id.");
  return id;
};
