/* eslint-disable @next/next/no-img-element */
import { forwardRef } from "react";
import { amountInWords, formatDay, formatMoney, formatNumber, formatPhone, paymentLabel, type BillSettings, type BillingBranch, type BrandInfo, type Sale } from "@/lib/billing/shared";

/**
 * The bill as printed / downloaded: brand letterhead (Rupa Feeds or RK Feeds)
 * with the branch's full address and the brand's GSTIN, "Bill of Supply" in the
 * middle, lines, totals in figures and words, customer signature line on the
 * left and the company stamp + branch signature on the right.
 * Plain light styles only (no dashboard tokens) so print and PDF look the same.
 */
export const BillDocument = forwardRef<HTMLDivElement, { sale: Sale; branch?: BillingBranch; settings: BillSettings }>(function BillDocument({ sale, branch, settings }, ref) {
  const brand: BrandInfo = settings[sale.brand] ?? settings.rupa;
  const paidSoFar = Math.round((sale.initialPaid + sale.credit.paymentsTotal) * 100) / 100;
  const address = branch?.billAddress || branch?.address || "";

  return (
    <div ref={ref} className="bill-doc bg-white px-8 py-8 text-zinc-900 sm:px-10">
      {/* letterhead */}
      {/* wraps on a phone (bill no. drops below); one row at print / PDF width */}
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex flex-[1_1_300px] items-start gap-4">
          {brand.logo && <img src={brand.logo} alt={brand.name} className="h-[72px] w-auto max-w-[120px] flex-none object-contain" />}
          <div className="min-w-0">
            <p className="font-display text-[22px] font-bold leading-tight tracking-[0.1em]">{brand.name}</p>
            {brand.tagline && <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-amber-700">{brand.tagline}</p>}
            {branch && (
              <div className="mt-2 text-[12px] leading-[1.5] text-zinc-600">
                <p className="font-semibold text-zinc-800">{branch.name} branch</p>
                {address && <p className="max-w-[340px] whitespace-pre-line">{address}</p>}
                {branch.phone && <p>Phone: {branch.phone}</p>}
              </div>
            )}
            {brand.gstin && (
              <p className="mt-1.5 text-[12px] font-semibold tracking-[0.04em] text-zinc-800">
                GSTIN: <span className="font-mono">{brand.gstin}</span>
              </p>
            )}
          </div>
        </div>
        <div className="ml-auto flex-none text-right">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Bill no.</p>
          <p className="font-display text-[19px] font-bold leading-tight">{sale.billNo}</p>
          <p className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Date</p>
          <p className="text-[13px] font-medium">{formatDay(sale.saleDate)}</p>
        </div>
      </header>

      {/* title */}
      <div className="my-6 flex items-center gap-4" aria-hidden="false">
        <span className="h-px flex-1 bg-zinc-300" />
        <h2 className="text-[14px] font-bold uppercase tracking-[0.28em] text-zinc-800">{settings.title || "Bill of Supply"}</h2>
        <span className="h-px flex-1 bg-zinc-300" />
      </div>

      {/* parties */}
      <div className="grid grid-cols-2 gap-6 text-[13px]">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Billed to</p>
          <p className="mt-1 text-[15px] font-semibold">{sale.customerName}</p>
          {sale.customerPhone && <p className="text-zinc-600">Phone: {formatPhone(sale.customerPhone)}</p>}
          {sale.customerVillage && <p className="text-zinc-600">{sale.customerVillage}</p>}
        </div>
        <div className="text-right">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Payment</p>
          <p className="mt-1 text-[14px] font-semibold">{paymentLabel(sale.paymentMode)}</p>
          {sale.paymentRef && <p className="text-zinc-600">Ref: {sale.paymentRef}</p>}
          {sale.vehicleNo && <p className="text-zinc-600">Vehicle: {sale.vehicleNo}</p>}
        </div>
      </div>

      {/* lines */}
      <table className="mt-6 w-full text-[13px]">
        <thead>
          <tr className="border-y border-zinc-300 bg-zinc-50 text-left text-[10.5px] font-semibold uppercase tracking-[0.1em] text-zinc-500">
            <th className="py-2 pl-2 pr-3">#</th>
            <th className="py-2 pr-3">Feed</th>
            <th className="py-2 pr-3 text-right">Bag size</th>
            <th className="py-2 pr-3 text-right">Bags</th>
            <th className="py-2 pr-3 text-right">Rate / bag</th>
            <th className="py-2 pr-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {sale.items.map((it, i) => (
            <tr key={i}>
              <td className="py-2.5 pl-2 pr-3 text-zinc-400">{i + 1}</td>
              <td className="py-2.5 pr-3 font-medium">{it.productName}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-zinc-600">{it.bagSizeKg ? `${it.bagSizeKg} kg` : "—"}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(it.bags)}</td>
              <td className="py-2.5 pr-3 text-right tabular-nums text-zinc-600">{formatMoney(it.rate)}</td>
              <td className="py-2.5 pr-2 text-right font-semibold tabular-nums">{formatMoney(it.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* totals */}
      <div className="mt-5 flex flex-wrap items-start justify-between gap-x-8 gap-y-4 border-t border-zinc-300 pt-4">
        <div className="max-w-[340px] flex-[1_1_220px] text-[12.5px] text-zinc-600">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Amount in words</p>
          <p className="mt-1 font-medium text-zinc-800">{amountInWords(sale.total)}</p>
          {sale.notes && (
            <p className="mt-3">
              <span className="font-semibold text-zinc-800">Note:</span> {sale.notes}
            </p>
          )}
        </div>
        <dl className="ml-auto w-64 max-w-full flex-none space-y-1.5 text-[13px]">
          <Row label="Total bags" value={formatNumber(sale.totalBags)} />
          <Row label="Subtotal" value={formatMoney(sale.subtotal)} />
          {sale.discount > 0 && <Row label="Discount" value={`− ${formatMoney(sale.discount)}`} />}
          <div className="flex justify-between border-t border-zinc-300 pt-2 text-[16px] font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(sale.total)}</dd>
          </div>
          {sale.credit.interestCharged > 0 && <Row label="Interest charged" value={formatMoney(sale.credit.interestCharged)} />}
          <Row label="Paid" value={formatMoney(paidSoFar)} />
          <div className={`flex justify-between font-semibold ${sale.credit.outstanding > 0 ? "text-amber-800" : "text-emerald-700"}`}>
            <dt>{sale.credit.outstanding > 0 ? "Balance due" : "Paid in full"}</dt>
            <dd className="tabular-nums">{formatMoney(sale.credit.outstanding)}</dd>
          </div>
        </dl>
      </div>

      {/* signatures */}
      <div className="mt-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-8">
        <div className="w-56 max-w-full">
          <div className="h-16" />
          <div className="border-t border-zinc-500 pt-1.5 text-center text-[12px] font-medium text-zinc-700">Customer Signature</div>
        </div>
        <div className="ml-auto flex min-w-0 items-end gap-3">
          <div className="flex-none">{brand.stamp ? <img src={brand.stamp} alt="Company stamp" className="h-[104px] w-[104px] object-contain" /> : <Seal name={brand.name} gstin={brand.gstin} />}</div>
          <div className="w-52 min-w-0 flex-[0_1_auto] text-center">
            <p className="text-[11px] font-semibold text-zinc-700">For {brand.name}</p>
            <div className="flex h-16 items-end justify-center">{branch?.signature && <img src={branch.signature} alt="Authorised signature" className="max-h-16 max-w-full object-contain" />}</div>
            <div className="border-t border-zinc-500 pt-1.5 text-[12px] font-medium text-zinc-700">{settings.signatoryLabel || "Authorised Signatory"}</div>
          </div>
        </div>
      </div>

      {settings.footer && <p className="mt-8 border-t border-dashed border-zinc-300 pt-4 text-center text-[11.5px] text-zinc-500">{settings.footer}</p>}
    </div>
  );
});

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-zinc-600">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/** Round company seal used when no stamp image is uploaded (same on every branch). */
function Seal({ name, gstin }: { name: string; gstin: string }) {
  const ink = "#4c1d95";
  const id = `seal-${name.replace(/\W+/g, "").toLowerCase() || "brand"}`;
  return (
    <svg viewBox="0 0 120 120" className="h-[104px] w-[104px] -rotate-6 opacity-90" role="img" aria-label={`${name} stamp`}>
      <defs>
        <path id={`${id}-top`} d="M 18 60 A 42 42 0 0 1 102 60" />
        <path id={`${id}-bottom`} d="M 22 64 A 38 38 0 0 0 98 64" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke={ink} strokeWidth="3" />
      <circle cx="60" cy="60" r="50" fill="none" stroke={ink} strokeWidth="1" />
      <circle cx="60" cy="60" r="29" fill="none" stroke={ink} strokeWidth="1" />
      <text fill={ink} fontSize="11.5" fontWeight="700" letterSpacing="2.2" fontFamily="Arial, sans-serif">
        <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">
          {name.toUpperCase()}
        </textPath>
      </text>
      <text fill={ink} fontSize="7" fontWeight="700" letterSpacing="1.2" fontFamily="Arial, sans-serif">
        <textPath href={`#${id}-bottom`} startOffset="50%" textAnchor="middle">
          {gstin ? `GSTIN ${gstin}` : "AUTHORISED"}
        </textPath>
      </text>
      <text x="60" y="57" fill={ink} fontSize="7.5" fontWeight="700" textAnchor="middle" letterSpacing="0.6" fontFamily="Arial, sans-serif">
        AUTHORISED
      </text>
      <text x="60" y="68" fill={ink} fontSize="7.5" fontWeight="700" textAnchor="middle" letterSpacing="0.6" fontFamily="Arial, sans-serif">
        SIGNATORY
      </text>
      <text x="14" y="63" fill={ink} fontSize="9" textAnchor="middle">★</text>
      <text x="106" y="63" fill={ink} fontSize="9" textAnchor="middle">★</text>
    </svg>
  );
}
