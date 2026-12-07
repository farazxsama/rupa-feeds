import { ok, handleError, requireAdmin } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await requireAdmin();
    return ok({ id: Number(s.sub), username: s.username });
  } catch (e) {
    return handleError(e, "auth/me");
  }
}
