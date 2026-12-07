import { ok, handleError, readJson, requireAdmin } from "@/lib/api";
import { createItem, listItems } from "@/lib/admin/repo";
import { collectionOf } from "@/lib/admin/params";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ name: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    return ok(await listItems(await collectionOf(ctx)));
  } catch (e) {
    return handleError(e, "collections GET");
  }
}

export async function POST(req: Request, ctx: Ctx) {
  try {
    await requireAdmin();
    const name = await collectionOf(ctx);
    const body = await readJson(req);
    const id = await createItem(name, body.data, body.isActive !== false);
    return ok({ id }, 201);
  } catch (e) {
    return handleError(e, "collections POST");
  }
}
