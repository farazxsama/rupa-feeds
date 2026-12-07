import "server-only";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE, getSecret, signSession } from "../authToken";
import { ApiError } from "../api";

export function assertAuthConfigured() {
  if (!getSecret()) {
    throw new ApiError(500, "AUTH_NOT_CONFIGURED", "Admin sign-in is disabled: set JWT_SECRET (at least 32 random characters) in the server environment.");
  }
}

export async function attachSession(res: NextResponse, user: { id: number; username: string }) {
  const token = await signSession({ sub: String(user.id), username: user.username });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}

export function clearSession(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
