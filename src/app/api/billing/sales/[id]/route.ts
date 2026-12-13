import { ok, handleError, parseId, readJson, requireUser } from "@/lib/api";
import { deleteSale, getSale, renameBill, updateSale } from "@/lib/billing/repo";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await getSale(user, parseId((await params).id)));
  } catch (e) {
    return handleError(e, "billing/sales/[id] GET");
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await updateSale(user, parseId((await params).id), await readJson(req)));
  } catch (e) {
    return handleError(e, "billing/sales/[id] PUT");
  }
}

/** Change only the bill number. Body: { billNo } */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await renameBill(user, parseId((await params).id), await readJson(req)));
  } catch (e) {
    return handleError(e, "billing/sales/[id] PATCH");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    await deleteSale(user, parseId((await params).id));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "billing/sales/[id] DELETE");
  }
}
