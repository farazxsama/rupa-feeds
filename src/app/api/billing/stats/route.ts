import { ok, handleError, requireUser } from "@/lib/api";
import { billingStats } from "@/lib/billing/repo";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const branch = new URL(req.url).searchParams.get("branch") ?? undefined;
    return ok(await billingStats(user, branch));
  } catch (e) {
    return handleError(e, "billing/stats");
  }
}
