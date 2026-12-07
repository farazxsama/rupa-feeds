import { ok, handleError, readJson, requireAdmin, ApiError } from "@/lib/api";
import { createAdmin, listAdmins, validateCredentials } from "@/lib/admin/users";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    return ok(await listAdmins());
  } catch (e) {
    return handleError(e, "account/users GET");
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await readJson(req);
    const { username, password, fields } = validateCredentials(body.username, body.password);
    if (body.confirm !== body.password) fields.confirm = "The passwords don't match.";
    if (Object.keys(fields).length) throw new ApiError(422, "VALIDATION", "Please fix the highlighted fields.", fields);
    const id = await createAdmin(username, password);
    return ok({ id, username }, 201);
  } catch (e) {
    return handleError(e, "account/users POST");
  }
}
