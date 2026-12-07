import { ok, handleError, readJson, requireAdmin, parseId, ApiError } from "@/lib/api";
import { deleteInquiry, setInquiryRead } from "@/lib/admin/inquiries";

type Ctx = { params: Promise<{ id: string }> };

/** Body: { isRead: boolean } */
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const id = parseId((await ctx.params).id);
    const body = await readJson(req);
    if (typeof body.isRead !== "boolean") throw new ApiError(400, "BAD_REQUEST", "isRead must be true or false.");
    await setInquiryRead(id, body.isRead);
    return ok({ id, isRead: body.isRead });
  } catch (e) {
    return handleError(e, "inquiry PATCH");
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    await deleteInquiry(parseId((await ctx.params).id));
    return ok({ deleted: true });
  } catch (e) {
    return handleError(e, "inquiry DELETE");
  }
}
