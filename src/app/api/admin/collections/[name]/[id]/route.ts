import { ok, handleError, readJson, requireAdmin, parseId, ApiError } from "@/lib/api";
import { deleteItem, setItemActive, updateItem } from "@/lib/admin/repo";
import { collectionOf } from "@/lib/admin/params";

type Ctx = { params: Promise<{ name: string; id: string }> };

/** Full update: { data, isActive? } */
export async function PUT(req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const name = await collectionOf(ctx);
    const id = parseId((await ctx.params).id);
    const body = await readJson(req);
    await updateItem(name, id, body.data, typeof body.isActive === "boolean" ? body.isActive : undefined);
    return ok({ id });
  } catch (e) {
    return handleError(e, "collection item PUT");
  }
}

/** Show / hide: { isActive } */
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const name = await collectionOf(ctx);
    const id = parseId((await ctx.params).id);
    const body = await readJson(req);
    if (typeof body.isActive !== "boolean") throw new ApiError(400, "BAD_REQUEST", "isActive must be true or false.");
    await setItemActive(name, id, body.isActive);
    return ok({ id, isActive: body.isActive });
  } catch (e) {
    return handleError(e, "collection item PATCH");
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const name = await collectionOf(ctx);
    await deleteItem(name, parseId((await ctx.params).id));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "collection item DELETE");
  }
}
