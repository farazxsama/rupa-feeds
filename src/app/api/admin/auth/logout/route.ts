import { ok } from "@/lib/api";
import { clearSession } from "@/lib/admin/session";

export async function POST() {
  return clearSession(ok({ signedOut: true }));
}
