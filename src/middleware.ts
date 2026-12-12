import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/authToken";

/**
 * Guards the admin and billing areas. Pages redirect to the right login page;
 * API calls get a JSON 401. Roles are enforced again in every API route and
 * server page (from the database) — the token's role is only used for routing:
 *   super_admin → /admin (website content) and /billing (every branch)
 *   staff       → /billing only (their branch)
 */
const PUBLIC_API = new Set(["/api/admin/auth/login", "/api/admin/auth/logout", "/api/admin/auth/status", "/api/admin/auth/setup"]);
const LOGIN_PAGES = new Set(["/admin/login", "/billing/login"]);

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/")) {
    if (PUBLIC_API.has(pathname) || session) return NextResponse.next();
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", message: "Your session has expired. Please sign in again." } },
      { status: 401 }
    );
  }

  const home = session?.role === "staff" ? "/billing" : "/admin";

  if (LOGIN_PAGES.has(pathname)) {
    // "?expired" = the server found the account removed/disabled: show the form instead of bouncing back.
    if (session && !searchParams.has("expired")) return NextResponse.redirect(new URL(pathname === "/billing/login" ? "/billing" : home, req.url));
    return NextResponse.next();
  }

  if (!session) {
    const login = new URL(pathname.startsWith("/billing") ? "/billing/login" : "/admin/login", req.url);
    if (pathname !== "/admin" && pathname !== "/billing") login.searchParams.set("from", pathname);
    const res = NextResponse.redirect(login);
    if (req.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  if (session.role === "staff" && pathname.startsWith("/admin")) return NextResponse.redirect(new URL("/billing", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/billing", "/billing/:path*", "/api/admin/:path*", "/api/billing/:path*"],
};
