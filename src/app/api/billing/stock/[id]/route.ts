import { ok, handleError, parseId, requireUser } from "@/lib/api";
import { deleteMove } from "@/lib/billing/catalogue";

type Ctx = { params: Promise<{ id: string }> };

/** Super admin: remove a wrong stock entry. */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    await deleteMove(user, parseId((await params).id));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "billing/stock/[id] DELETE");
  }
}
