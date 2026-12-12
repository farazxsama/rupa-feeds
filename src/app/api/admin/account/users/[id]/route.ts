import { ok, handleError, readJson, requireAdmin, parseId } from "@/lib/api";
import { deleteAdmin, parseUserInput, updateUser } from "@/lib/admin/users";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const me = await requireAdmin();
    const id = parseId((await params).id);
    const input = await parseUserInput(await readJson(req), { creating: false });
    await updateUser(id, input, me.id);
    return ok({ updated: true });
  } catch (e) {
    return handleError(e, "account/users PUT");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const me = await requireAdmin();
    await deleteAdmin(parseId((await params).id), me.id);
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "account/users DELETE");
  }
}
