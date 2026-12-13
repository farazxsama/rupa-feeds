import { ok, handleError, readJson, requireUser } from "@/lib/api";
import { createProduct, listCatalogue } from "@/lib/billing/catalogue";

export const dynamic = "force-dynamic";

/** Feed types with stock (super admin also gets switched-off ones). */
export async function GET() {
  try {
    const user = await requireUser();
    return ok(await listCatalogue(user, { includeInactive: user.role === "super_admin" }));
  } catch (e) {
    return handleError(e, "billing/catalogue GET");
  }
}

/** Super admin: add a feed type. Body: { category, typeName, bagSizeKg?, rate?, isActive?, sortOrder? } */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    return ok({ id: await createProduct(user, await readJson(req)) }, 201);
  } catch (e) {
    return handleError(e, "billing/catalogue POST");
  }
}
