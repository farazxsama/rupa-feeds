import { ok, handleError, parseId, readJson, requireUser } from "@/lib/api";
import { deleteProduct, updateProduct } from "@/lib/billing/catalogue";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    await updateProduct(user, parseId((await params).id), await readJson(req));
    return ok({ saved: true });
  } catch (e) {
    return handleError(e, "billing/catalogue/[id] PUT");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    await deleteProduct(user, parseId((await params).id));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "billing/catalogue/[id] DELETE");
  }
}
