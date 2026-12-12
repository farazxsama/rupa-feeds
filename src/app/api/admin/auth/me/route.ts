import { ok, handleError, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await requireUser());
  } catch (e) {
    return handleError(e, "auth/me");
  }
}
