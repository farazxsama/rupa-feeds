import { ok, handleError, parseId, readJson, requireUser } from "@/lib/api";
import { deletePayment, updatePayment } from "@/lib/billing/repo";

type Ctx = { params: Promise<{ id: string }> };

/** Correct a payment. Body: { amount, paidOn, mode, note? } → the updated bill */
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await updatePayment(user, parseId((await params).id), await readJson(req)));
  } catch (e) {
    return handleError(e, "billing/payments/[id] PUT");
  }
}

/** Super admin: remove a payment → the updated bill */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await deletePayment(user, parseId((await params).id)));
  } catch (e) {
    return handleError(e, "billing/payments/[id] DELETE");
  }
}
