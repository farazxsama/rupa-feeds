import { ok, handleError, requireUser } from "@/lib/api";
import { searchCustomers } from "@/lib/billing/repo";

export const dynamic = "force-dynamic";

/** ?q=name / village / phone digits, ?limit=, ?branch= (super admin), ?due=1 */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const sp = new URL(req.url).searchParams;
    return ok(
      await searchCustomers(user, sp.get("q") ?? "", {
        limit: Number(sp.get("limit")) || 20,
        branch: sp.get("branch") ?? undefined,
        dueOnly: sp.get("due") === "1",
      })
    );
  } catch (e) {
    return handleError(e, "billing/customers GET");
  }
}
