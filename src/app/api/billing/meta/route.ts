import { ok, handleError, requireUser } from "@/lib/api";
import { billingProducts, listBranches, todayYmd } from "@/lib/billing/repo";
import { listCatalogue } from "@/lib/billing/catalogue";
import { getDoc } from "@/lib/content";
import type { BillingMeta } from "@/lib/billing/shared";

export const dynamic = "force-dynamic";

/** Everything the counter screen needs up front: who is signed in, branches, feeds + stock, bill settings, today's date. */
export async function GET() {
  try {
    const user = await requireUser();
    const [branches, products, catalogue, settings] = await Promise.all([listBranches(), billingProducts(), listCatalogue(user), getDoc("billing")]);
    const data: BillingMeta = {
      user: { id: user.id, name: user.name, username: user.username, role: user.role, branchId: user.branchId, branchName: user.branchName },
      branches: user.role === "staff" ? branches.filter((b) => b.id === user.branchId) : branches,
      catalogue,
      products: products.filter((p) => !catalogue.some((c) => c.name.toLowerCase() === p.toLowerCase())),
      settings,
      today: todayYmd(),
    };
    return ok(data);
  } catch (e) {
    return handleError(e, "billing/meta");
  }
}
