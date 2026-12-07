import { ok, handleError, readJson, requireAdmin, ApiError } from "@/lib/api";
import { getDocAdmin, resetDoc, saveDoc } from "@/lib/admin/repo";
import { isDocKey } from "@/content/registry";
import type { DocKey } from "@/content/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ key: string }> };

async function keyOf(ctx: Ctx): Promise<DocKey> {
  const { key } = await ctx.params;
  if (!isDocKey(key)) throw new ApiError(404, "UNKNOWN_DOCUMENT", `There is no editable page called “${key}”.`);
  return key;
}

export async function GET(_req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    return ok(await getDocAdmin(await keyOf(ctx)));
  } catch (e) {
    return handleError(e, "content GET");
  }
}

export async function PUT(req: Request, ctx: Ctx) {
  try {
    const s = await requireAdmin();
    const key = await keyOf(ctx);
    const body = await readJson(req);
    const data = await saveDoc(key, body.data, s.username);
    return ok({ data, source: "database", updatedAt: new Date().toISOString(), updatedBy: s.username });
  } catch (e) {
    return handleError(e, "content PUT");
  }
}

/** Reset: removes the saved version so the built-in default shows again. */
export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const key = await keyOf(ctx);
    await resetDoc(key);
    return ok(await getDocAdmin(key));
  } catch (e) {
    return handleError(e, "content DELETE");
  }
}
