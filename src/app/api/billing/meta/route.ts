import { ok, handleError, requireUser } from "@/lib/api";
import { billingProducts, listBranches, todayYmd } from "@/lib/billing/repo";
import type { BillingMeta } from "@/lib/billing/shared";

export const dynamic = "force-dynamic";

/** Everything the counter screen needs up front: who is signed in, branches, feed names, today's date. */
export async function GET() {
  try {
    const user = await requireUser();
    const [branches, products] = await Promise.all([listBranches(), billingProducts()]);
    const data: BillingMeta = {
      user: { id: user.id, name: user.name, username: user.username, role: user.role, branchId: user.branchId, branchName: user.branchName },
      branches: user.role === "staff" ? branches.filter((b) => b.id === user.branchId) : branches,
      products,
      today: todayYmd(),
    };
    return ok(data);
  } catch (e) {
    return handleError(e, "billing/meta");
  }
}
