import { ok, handleError, readJson, ApiError, clientIp } from "@/lib/api";
import { checkPassword, findAdmin, touchLogin, validateCredentials } from "@/lib/admin/users";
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
    resetRateLimit(key);
    await touchLogin(user.id);
    return attachSession(ok({ username: user.username }), { id: user.id, username: user.username });
  } catch (e) {
    return handleError(e, "auth/login");
  }
}
