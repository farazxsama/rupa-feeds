import { ok, handleError, readJson, requireAdmin, ApiError } from "@/lib/api";
import { reorderItems } from "@/lib/admin/repo";
import { collectionOf } from "@/lib/admin/params";

/** Body: { ids: number[] } in the new display order. */
export async function POST(req: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    await requireAdmin();
    const name = await collectionOf(ctx);
    const body = await readJson(req);
    const ids = Array.isArray(body.ids) ? body.ids.map(Number) : [];
    if (ids.length === 0 || ids.some((n) => !Number.isInteger(n) || n <= 0) || new Set(ids).size !== ids.length) {
      throw new ApiError(400, "BAD_REQUEST", "ids must be a list of unique entry ids.");
    }
    await reorderItems(name, ids);
    return ok({ reordered: ids.length });
  } catch (e) {
    return handleError(e, "collection reorder");
  }
}
