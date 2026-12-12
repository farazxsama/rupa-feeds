import { ok, handleError, readJson, ApiError, clientIp } from "@/lib/api";
import { countAdmins, createAdmin, validateCredentials } from "@/lib/admin/users";
import { assertAuthConfigured, attachSession } from "@/lib/admin/session";
import { rateLimit } from "@/lib/rateLimit";
import { isDbConfigured, DbNotConfiguredError } from "@/lib/db";

/** Public, but only works while there are no admin accounts at all. */
export async function POST(req: Request) {
  try {
    assertAuthConfigured();
    if (!isDbConfigured()) throw new DbNotConfiguredError();
    if (!rateLimit(`setup:${clientIp(req)}`, 10, 15 * 60_000).ok) throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Try again in a few minutes.");
    const body = await readJson(req);
    const { username, password, fields } = validateCredentials(body.username, body.password);
    if (body.password !== body.confirm) fields.confirm = "The passwords don't match.";
    if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", "Please fix the highlighted fields.", fields);
    if ((await countAdmins()) > 0) throw new ApiError(403, "SETUP_DONE", "An admin account already exists. Sign in instead.");
    const id = await createAdmin(username, password, { role: "super_admin", fullName: username });
    return attachSession(ok({ username, role: "super_admin", home: "/admin" }, 201), { id, username, role: "super_admin" });
  } catch (e) {
    return handleError(e, "auth/setup");
  }
}
