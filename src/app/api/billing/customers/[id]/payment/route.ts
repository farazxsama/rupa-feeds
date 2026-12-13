import { ok, handleError, parseId, readJson, requireUser } from "@/lib/api";
import { payCustomer } from "@/lib/billing/repo";

type Ctx = { params: Promise<{ id: string }> };

/** Money received from a customer, split over their open bills (oldest first). Body: { amount, paidOn?, mode?, note? } */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    return ok(await payCustomer(user, parseId((await params).id), await readJson(req)), 201);
  } catch (e) {
    return handleError(e, "billing/customers/[id]/payment");
  }
}
