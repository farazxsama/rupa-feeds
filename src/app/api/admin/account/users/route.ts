import { ok, handleError, readJson, requireAdmin } from "@/lib/api";
import { createAdmin, listAdmins, parseUserInput } from "@/lib/admin/users";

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
    const input = await parseUserInput(await readJson(req), { creating: true });
    const id = await createAdmin(input.username, input.password!, input);
    return ok({ id, username: input.username }, 201);
  } catch (e) {
    return handleError(e, "account/users POST");
  }
}
