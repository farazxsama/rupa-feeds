import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "../authToken";

/** The signed-in admin for server components; redirects to the login page otherwise. */
export async function currentAdmin() {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) redirect("/admin/login");
  return { id: Number(s.sub), username: s.username };
}
