import { ok, handleError, readJson, requireAdmin, ApiError } from "@/lib/api";
import { checkPassword, findAdminById, passwordProblem, setPassword } from "@/lib/admin/users";

export async function POST(req: Request) {
  try {
    const s = await requireAdmin();
    const body = await readJson(req);
    const current = typeof body.current === "string" ? body.current : "";
    const next = typeof body.next === "string" ? body.next : "";
    const fields: Record<string, string> = {};
    if (!current) fields.current = "Enter your current password.";
    const problem = passwordProblem(next);
    if (problem) fields.next = problem;
    else if (next === current) fields.next = "Choose a password different from the current one.";
    if (body.confirm !== next) fields.confirm = "The passwords don't match.";
    if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", "Please fix the highlighted fields.", fields);

    const user = await findAdminById(Number(s.sub));
    if (!user) throw new ApiError(404, "NOT_FOUND", "Your account no longer exists. Sign in again.");
    if (!(await checkPassword(user, current))) {
      throw new ApiError(422, "VALIDATION", "Your current password is incorrect.", { current: "Incorrect password." });
    }
    await setPassword(user.id, next);
    return ok({ changed: true });
  } catch (e) {
    return handleError(e, "account/password");
  }
}
