import { SignJWT, jwtVerify } from "jose";

/**
 * Admin session token (HS256 JWT in an httpOnly cookie). Edge-safe: used by
 * the middleware as well as the API routes. In production JWT_SECRET must be
 * set (≥ 32 characters); without it logins are refused rather than signed
 * with a guessable key.
 */

export const SESSION_COOKIE = "rupa_admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours

export type Role = "super_admin" | "staff";
export const ROLES: Role[] = ["super_admin", "staff"];
export const isRole = (v: unknown): v is Role => v === "super_admin" || v === "staff";

/** `role` in the token is only used for routing in the middleware; API routes re-read the user from the database. */
export type SessionPayload = { sub: string; username: string; role: Role };

const DEV_SECRET = "dev-only-secret-change-me-dev-only-secret";

export function getSecret(): Uint8Array | null {
  const s = process.env.JWT_SECRET?.trim();
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  if (process.env.NODE_ENV !== "production") return new TextEncoder().encode(DEV_SECRET);
  return null;
}

export async function signSession(p: SessionPayload): Promise<string> {
  const secret = getSecret();
  if (!secret) throw new Error("JWT_SECRET is missing or shorter than 32 characters.");
  return new SignJWT({ username: p.username, role: p.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret);
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  const secret = getSecret();
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.username !== "string") return null;
    return { sub: payload.sub, username: payload.username, role: isRole(payload.role) ? payload.role : "super_admin" };
  } catch {
    return null;
  }
}
