import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/authToken";

/**
 * Guards the admin area. Pages redirect to /admin/login; API calls get a JSON
 * 401. The login / first-admin setup endpoints stay public.
 */
const PUBLIC_API = new Set(["/api/admin/auth/login", "/api/admin/auth/logout", "/api/admin/auth/status", "/api/admin/auth/setup"]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname.startsWith("/api/admin")) {
    if (PUBLIC_API.has(pathname) || session) return NextResponse.next();
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", message: "Your session has expired. Please sign in again." } },
      { status: 401 }
    );
  }

  if (pathname === "/admin/login") {
    return session ? NextResponse.redirect(new URL("/admin", req.url)) : NextResponse.next();
  }

  if (!session) {
    const login = new URL("/admin/login", req.url);
    if (pathname !== "/admin") login.searchParams.set("from", pathname);
    const res = NextResponse.redirect(login);
    if (req.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
