import { ok, handleError, parseId, readJson, requireUser } from "@/lib/api";
import { getCustomer, updateCustomer } from "@/lib/billing/repo";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await getCustomer(user, parseId((await params).id)));
  } catch (e) {
    return handleError(e, "billing/customers/[id] GET");
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await updateCustomer(user, parseId((await params).id), await readJson(req)));
  } catch (e) {
    return handleError(e, "billing/customers/[id] PUT");
  }
}
