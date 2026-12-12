import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "../authToken";
import { loadSessionUser, type AppUser } from "./users";

/**
 * The signed-in user for server components. Redirects to the login page when
 * signed out (or the account was removed / disabled).
 */
export async function currentUser(loginPath = "/admin/login"): Promise<AppUser> {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) redirect(loginPath);
  // A database failure here throws to the route's error boundary, which explains it.
  const user = await loadSessionUser(Number(s.sub));
  if (!user) redirect(`${loginPath}?expired=1`);
  return user;
}

/** Super admins only; counter staff are sent to the billing dashboard. */
export async function currentAdmin(): Promise<AppUser> {
  const user = await currentUser("/admin/login");
  if (user.role !== "super_admin") redirect("/billing");
  return user;
}
