import { ok, handleError, requireAdmin } from "@/lib/api";
import { listInquiries } from "@/lib/admin/inquiries";
import { isDbConfigured, DbNotConfiguredError } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    if (!isDbConfigured()) throw new DbNotConfiguredError();
    const sp = new URL(req.url).searchParams;
    const page = Math.max(1, Math.floor(Number(sp.get("page")) || 1));
    const pageSize = Math.min(100, Math.max(5, Math.floor(Number(sp.get("pageSize")) || 20)));
    const filter = sp.get("filter") === "unread" ? "unread" : "all";
    const q = (sp.get("q") ?? "").trim().slice(0, 100);
    return ok(await listInquiries({ page, pageSize, filter, q }));
  } catch (e) {
    return handleError(e, "inquiries GET");
  }
}
