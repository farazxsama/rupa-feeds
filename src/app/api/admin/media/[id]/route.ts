import { ok, handleError, readJson, requireAdmin, parseId } from "@/lib/api";
import { deleteMedia, updateMediaAlt } from "@/lib/admin/media";

type Ctx = { params: Promise<{ id: string }> };

/** Body: { alt } */
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const id = parseId((await ctx.params).id);
    const body = await readJson(req);
    await updateMediaAlt(id, typeof body.alt === "string" ? body.alt.trim() : "");
    return ok({ id });
  } catch (e) {
    return handleError(e, "media PATCH");
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    await deleteMedia(parseId((await ctx.params).id));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "media DELETE");
  }
}
