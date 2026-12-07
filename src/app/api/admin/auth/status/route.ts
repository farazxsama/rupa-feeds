import { ok, handleError } from "@/lib/api";
import { dbStatus } from "@/lib/admin/repo";
import { countAdmins } from "@/lib/admin/users";
import { getSecret } from "@/lib/authToken";

export const dynamic = "force-dynamic";

/** Public: tells the login page whether it should show sign-in, first-admin setup, or a setup notice. */
export async function GET() {
  try {
    const db = await dbStatus();
    const authConfigured = !!getSecret();
    const needsSetup = db.state === "ready" ? (await countAdmins()) === 0 : false;
    return ok({ db, authConfigured, needsSetup });
  } catch (e) {
    return handleError(e, "auth/status");
  }
}
