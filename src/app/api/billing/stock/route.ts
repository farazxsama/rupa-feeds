import { ok, handleError, readJson, requireUser } from "@/lib/api";
import { addStock, listCatalogue, listMoves } from "@/lib/billing/catalogue";

export const dynamic = "force-dynamic";

/** Stock in hand per feed type and branch + latest stock entries. ?branch= (super admin) */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const branch = new URL(req.url).searchParams.get("branch") ?? undefined;
    const [catalogue, moves] = await Promise.all([listCatalogue(user, { includeInactive: user.role === "super_admin" }), listMoves(user, branch)]);
    return ok({ catalogue, moves });
  } catch (e) {
    return handleError(e, "billing/stock GET");
  }
}

/** Super admin: stock received or counted. Body: { branchId, productId, qty, kind: "in" | "count", movedOn?, note? } */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await addStock(user, await readJson(req));
    return ok({ saved: true }, 201);
  } catch (e) {
    return handleError(e, "billing/stock POST");
  }
}
