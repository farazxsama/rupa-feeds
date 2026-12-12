import { ok, handleError, readJson, requireUser } from "@/lib/api";
import { createSale, listSales, type SaleFilters } from "@/lib/billing/repo";

export const dynamic = "force-dynamic";

/** ?from=&to= (YYYY-MM-DD) &branch= &mode= &q= &due=1 &customer= &page= &pageSize= */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const f = Object.fromEntries(new URL(req.url).searchParams) as SaleFilters;
    return ok(await listSales(user, f));
  } catch (e) {
    return handleError(e, "billing/sales GET");
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    return ok(await createSale(user, await readJson(req)), 201);
  } catch (e) {
    return handleError(e, "billing/sales POST");
  }
}
