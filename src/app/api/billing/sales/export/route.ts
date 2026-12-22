import { handleError, requireUser } from "@/lib/api";
import { exportSales, type SaleFilters } from "@/lib/billing/repo";
import { interestMethodShort, paymentLabel } from "@/lib/billing/shared";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // quote, and neutralise spreadsheet formulas
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) || safe !== s ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV of the bills matching the same filters as the list (opens in Excel / Google Sheets). */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const f = Object.fromEntries(new URL(req.url).searchParams) as SaleFilters;
    const rows = await exportSales(user, f);
    const head = ["Bill no", "Brand", "Date", "Branch", "Customer", "Phone", "Village", "Items", "Bags", "Subtotal", "Discount", "Total", "Paid", "Due (principal)", "Payment", "Interest %/month", "Interest method", "Reference", "Vehicle", "Notes", "Billed by"];
    const lines = rows.map((r) =>
      [r.billNo, r.brand === "rk" ? "RK Feeds" : "Rupa Feeds", r.saleDate, r.branchName, r.customerName, r.customerPhone, r.customerVillage, r.itemsSummary, r.totalBags, r.subtotal, r.discount, r.total, r.amountPaid, r.due, paymentLabel(r.paymentMode), r.interestRate || "", r.paymentMode === "credit" && r.interestRate ? interestMethodShort(r.interestMethod) : "", r.paymentRef, r.vehicleNo, r.notes, r.createdByName]
        .map(cell)
        .join(",")
    );
    const csv = "\uFEFF" + [head.join(","), ...lines].join("\r\n");
    const name = `rupa-sales-${f.from || "all"}${f.to ? `-to-${f.to}` : ""}.csv`;
    return new Response(csv, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    return handleError(e, "billing/sales/export");
  }
}
