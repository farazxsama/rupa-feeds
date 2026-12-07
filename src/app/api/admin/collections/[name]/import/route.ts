import { ok, handleError, requireAdmin } from "@/lib/api";
import { importDefaults } from "@/lib/admin/repo";
import { collectionOf } from "@/lib/admin/params";

/** Copies the built-in entries into the (empty) table so they become editable. */
export async function POST(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    await requireAdmin();
    const imported = await importDefaults(await collectionOf(ctx));
    return ok({ imported });
  } catch (e) {
    return handleError(e, "collection import");
  }
}
