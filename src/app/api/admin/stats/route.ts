import { ok, handleError, requireAdmin } from "@/lib/api";
import { dashboardStats, dbStatus } from "@/lib/admin/repo";

export const dynamic = "force-dynamic";

/** Dashboard overview. Always 200 with the database state, so the dashboard can explain what's missing. */
export async function GET() {
  try {
    await requireAdmin();
    const db = await dbStatus();
    return ok({ db, stats: db.state === "ready" ? await dashboardStats() : null });
  } catch (e) {
    return handleError(e, "stats GET");
  }
}
