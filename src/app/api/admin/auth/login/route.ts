import { ok, handleError, readJson, ApiError, clientIp } from "@/lib/api";
import { checkPassword, findAdmin, rowRole, touchLogin, validateCredentials } from "@/lib/admin/users";
import { assertAuthConfigured, attachSession } from "@/lib/admin/session";
import { rateLimit, resetRateLimit } from "@/lib/rateLimit";
import { isDbConfigured, DbNotConfiguredError } from "@/lib/db";

export async function POST(req: Request) {
  try {
    assertAuthConfigured();
    if (!isDbConfigured()) throw new DbNotConfiguredError();
    const key = `login:${clientIp(req)}`;
    const limit = rateLimit(key, 8, 15 * 60_000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", `Too many sign-in attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} minute(s).`);
    }
    const body = await readJson(req);
    const { username, password, fields } = validateCredentials(body.username, body.password, { checkStrength: false });
    if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", "Enter your username and password.", fields);
    const user = await findAdmin(username);
    if (!(await checkPassword(user, password)) || !user) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Incorrect username or password.");
    }
    if (!user.is_active) throw new ApiError(403, "ACCOUNT_DISABLED", "This account is disabled. Please contact the super admin.");
    const role = rowRole(user);
    if (role === "staff" && !user.branch_id) {
      throw new ApiError(403, "NO_BRANCH", "Your account isn't linked to a branch yet. Please ask the super admin to assign one.");
    }
    resetRateLimit(key);
    await touchLogin(user.id);
    return attachSession(ok({ username: user.username, role, home: role === "staff" ? "/billing" : "/admin" }), { id: user.id, username: user.username, role });
  } catch (e) {
    return handleError(e, "auth/login");
  }
}
