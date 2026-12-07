import { ok, handleError, requireAdmin, parseId } from "@/lib/api";
import { deleteAdmin } from "@/lib/admin/users";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireAdmin();
    await deleteAdmin(parseId((await params).id), Number(s.sub));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "account/users DELETE");
  }
}
