"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/admin/ui";
import { formatDay, formatMoney, paymentLabel, type LedgerEntry, type SalePayment } from "@/lib/billing/shared";

const KIND: Record<LedgerEntry["kind"], { label: string; tone: "slate" | "green" | "violet" | "teal" }> = {
  bill: { label: "Bill", tone: "slate" },
  counter: { label: "Paid at counter", tone: "teal" },
  interest: { label: "Interest", tone: "violet" },
  payment: { label: "Payment", tone: "green" },
};

/** Date-wise record of a bill's (or a customer's) credit: bill, payments, monthly interest, running balance. */
export function LedgerTable({
  entries,
  payments,
  onEdit,
  onDelete,
  canDelete,
  showBill,
}: {
  entries: (LedgerEntry & { billNo?: string; saleId?: number })[];
  payments: SalePayment[];
  onEdit?: (p: SalePayment) => void;
  onDelete?: (paymentId: number) => void;
  canDelete?: boolean;
  /** Customer view: show which bill each line belongs to (running balance is per bill). */
  showBill?: boolean;
}) {
  const byId = new Map(payments.map((p) => [p.id, p]));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13.5px]">
        <thead>
          <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            <th className="px-5 py-2.5">Date</th>
            {showBill && <th className="py-2.5 pr-3">Bill</th>}
            <th className="py-2.5 pr-3">Entry</th>
            <th className="py-2.5 pr-3 text-right">Charged</th>
            <th className="py-2.5 pr-3 text-right">Received</th>
            <th className="py-2.5 pr-3 text-right">{showBill ? "Bill balance" : "Balance"}</th>
            {onEdit && <th className="py-2.5 pr-5" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {entries.map((e, i) => {
            const p = e.paymentId ? byId.get(e.paymentId) : undefined;
            const charged = e.kind === "bill" || e.kind === "interest";
            return (
              <tr key={`${e.saleId ?? ""}-${e.kind}-${e.paymentId ?? i}-${e.date}`} className="align-top">
                <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">{formatDay(e.date)}</td>
                {showBill && (
                  <td className="whitespace-nowrap py-3 pr-3">
                    {e.saleId ? (
                      <Link href={`/billing/sales/${e.saleId}`} className="font-semibold text-slate-700 hover:text-dash-700">
                        {e.billNo}
                      </Link>
                    ) : null}
                  </td>
                )}
                <td className="py-3 pr-3">
                  <Badge tone={KIND[e.kind].tone}>{KIND[e.kind].label}</Badge>
                  {p && (
                    <span className="mt-1 block text-[12px] text-slate-500">
                      {paymentLabel(p.mode)}
                      {(e.toInterest ?? 0) > 0 && ` · ${formatMoney(e.toInterest ?? 0)} to interest`}
                      {p.note && ` · ${p.note}`}
                      {p.createdByName && ` · by ${p.createdByName}`}
                    </span>
                  )}
                </td>
                <td className="py-3 pr-3 text-right tabular-nums text-slate-900">{charged ? formatMoney(e.amount) : ""}</td>
                <td className="py-3 pr-3 text-right tabular-nums text-emerald-700">{charged ? "" : formatMoney(e.amount)}</td>
                <td className="py-3 pr-3 text-right font-semibold tabular-nums text-slate-900">{formatMoney(e.balance)}</td>
                {onEdit && (
                  <td className="whitespace-nowrap py-2 pr-5 text-right">
                    {p && (
                      <>
                        <button type="button" onClick={() => onEdit(p)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900" aria-label={`Edit payment of ${formatMoney(p.amount)}`}>
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        {canDelete && onDelete && (
                          <button type="button" onClick={() => onDelete(p.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete payment of ${formatMoney(p.amount)}`}>
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
