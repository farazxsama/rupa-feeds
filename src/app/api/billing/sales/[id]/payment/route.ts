import { ok, handleError, parseId, readJson, requireUser } from "@/lib/api";
import { addPayment } from "@/lib/billing/repo";

type Ctx = { params: Promise<{ id: string }> };

/** Record money received later against a bill's balance. Body: { amount, paidOn?, mode?, note? } */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await addPayment(user, parseId((await params).id), await readJson(req)));
  } catch (e) {
    return handleError(e, "billing/sales/[id]/payment");
  }
}
