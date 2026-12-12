"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, HandCoins, Pencil, Printer, Repeat2, Trash2 } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Badge, Button, Card, ConfirmDialog, FormSkeleton, Modal, Notice } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { useBillingMeta } from "./useBillingMeta";
import { formatDay, formatMoney, formatNumber, formatPhone, paymentLabel, type Sale } from "@/lib/billing/shared";

/** One bill: printable invoice + actions (print, edit, record payment, repeat, delete). */
export default function BillView({ id, autoPrint }: { id: number; autoPrint?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { meta } = useBillingMeta();
  const [sale, setSale] = useState<Sale | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [payErr, setPayErr] = useState<string | undefined>();
  const [payBusy, setPayBusy] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  const printed = useRef(false);

  const load = useCallback(async () => {
    try {
      setSale(await api<Sale>(`/api/billing/sales/${id}`));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (autoPrint && sale && meta && !printed.current) {
      printed.current = true;
      setTimeout(() => window.print(), 300);
    }
  }, [autoPrint, sale, meta]);

  const pay = async () => {
    setPayBusy(true);
    setPayErr(undefined);
    try {
      setSale(await api<Sale>(`/api/billing/sales/${id}/payment`, { method: "POST", body: { amount } }));
      toast.success("Payment recorded");
      setPayOpen(false);
      setAmount("");
    } catch (e) {
      setPayErr(e instanceof AdminApiError ? e.fields.amount || e.message : errorMessage(e));
    } finally {
      setPayBusy(false);
    }
  };

  const remove = async () => {
    setDelBusy(true);
    try {
      await api(`/api/billing/sales/${id}`, { method: "DELETE" });
      toast.success("Bill deleted", sale?.billNo);
      router.push("/billing/sales");
    } catch (e) {
      toast.error("Not deleted", errorMessage(e));
      setDelBusy(false);
    }
  };

  if (error) {
    return (
      <Notice tone="error" title="Couldn't open this bill" action={<Link href="/billing/sales" className="text-sm font-semibold underline">Back to bills</Link>}>
        {error}
      </Notice>
    );
  }
  if (!sale) return <FormSkeleton rows={4} />;

  const branch = meta?.branches.find((b) => b.id === sale.branchId);
  const isSuper = meta?.user.role === "super_admin";

  return (
    <div className="mx-auto max-w-[860px]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/billing/sales" className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-slate-500 hover:text-slate-900">
          <ArrowLeft size={16} aria-hidden="true" /> All bills
        </Link>
        <div className="flex flex-wrap gap-2">
          {sale.due > 0 && (
            <Button variant="secondary" icon={<HandCoins size={16} aria-hidden="true" />} onClick={() => setPayOpen(true)}>
              Record payment
            </Button>
          )}
          <Button variant="secondary" icon={<Repeat2 size={16} aria-hidden="true" />} onClick={() => router.push(`/billing?repeat=${sale.id}`)}>
            Repeat bill
          </Button>
          <Button variant="secondary" icon={<Pencil size={15} aria-hidden="true" />} onClick={() => router.push(`/billing/sales/${sale.id}/edit`)}>
            Edit
          </Button>
          {isSuper && (
            <Button variant="ghost" className="!text-red-600 hover:!bg-red-50" icon={<Trash2 size={15} aria-hidden="true" />} onClick={() => setDelOpen(true)}>
              Delete
            </Button>
          )}
          <Button icon={<Printer size={16} aria-hidden="true" />} onClick={() => window.print()}>
            Print bill
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden print:rounded-none print:shadow-none print:ring-0">
        {/* letterhead */}
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-100 bg-[linear-gradient(160deg,#05058c_0%,#030360_100%)] px-8 py-7 text-white print:bg-none print:text-slate-900 print:[-webkit-print-color-adjust:exact]">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/rupa-logo.png" alt="Rupa Feeds" className="h-14 w-auto" />
            <div>
              <p className="font-display text-xl font-bold tracking-[0.12em]">RUPA FEEDS</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300 print:text-gold-600">Best Feed, Best Growth</p>
              {branch && (
                <p className="mt-2 max-w-xs text-[12.5px] leading-snug text-white/75 print:text-slate-600">
                  {branch.name}
                  {branch.address && <> · {branch.address}</>}
                  {branch.phone && <> · {branch.phone}</>}
                </p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60 print:text-slate-500">Bill</p>
            <p className="font-display text-2xl font-bold">{sale.billNo}</p>
            <p className="mt-1 text-[13px] text-white/75 print:text-slate-600">{formatDay(sale.saleDate)}</p>
          </div>
        </div>

        <div className="space-y-7 px-8 py-7">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Billed to</p>
              <p className="mt-1 text-[16px] font-semibold text-slate-900">
                <Link href={`/billing/customers/${sale.customerId}`} className="hover:underline print:no-underline">
                  {sale.customerName}
                </Link>
              </p>
              <p className="text-[14px] text-slate-600">{formatPhone(sale.customerPhone)}</p>
              {sale.customerVillage && <p className="text-[14px] text-slate-600">{sale.customerVillage}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Payment</p>
              <p className="mt-1 text-[15px] font-semibold text-slate-900">{paymentLabel(sale.paymentMode)}</p>
              {sale.paymentRef && <p className="text-[13px] text-slate-500">Ref: {sale.paymentRef}</p>}
              {sale.vehicleNo && <p className="text-[13px] text-slate-500">Vehicle: {sale.vehicleNo}</p>}
              <div className="mt-2 sm:flex sm:justify-end">
                {sale.due > 0 ? <Badge tone="amber">Balance due {formatMoney(sale.due)}</Badge> : <Badge tone="green">Paid in full</Badge>}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[14px]">
              <thead>
                <tr className="border-y border-slate-200 text-left text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Feed</th>
                  <th className="py-2.5 pr-3 text-right">Bag</th>
                  <th className="py-2.5 pr-3 text-right">Bags</th>
                  <th className="py-2.5 pr-3 text-right">Rate</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sale.items.map((it, i) => (
                  <tr key={i}>
                    <td className="py-3 pr-3 text-slate-400">{i + 1}</td>
                    <td className="py-3 pr-3 font-medium text-slate-900">{it.productName}</td>
                    <td className="py-3 pr-3 text-right tabular-nums text-slate-600">{it.bagSizeKg ? `${it.bagSizeKg} kg` : "—"}</td>
                    <td className="py-3 pr-3 text-right tabular-nums text-slate-900">{formatNumber(it.bags)}</td>
                    <td className="py-3 pr-3 text-right tabular-nums text-slate-600">{formatMoney(it.rate)}</td>
                    <td className="py-3 text-right font-semibold tabular-nums text-slate-900">{formatMoney(it.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-sm text-[13px] text-slate-500">
              {sale.notes && (
                <p className="mb-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-700">
                  <span className="font-semibold">Note:</span> {sale.notes}
                </p>
              )}
              <p>
                Billed by {sale.createdByName || "—"}
                {sale.updatedByName && sale.updatedByName !== sale.createdByName && <> · edited by {sale.updatedByName}</>}
              </p>
            </div>
            <dl className="w-full space-y-2 text-[14px] sm:w-72">
              <div className="flex justify-between text-slate-600">
                <dt>Total bags</dt>
                <dd className="tabular-nums">{formatNumber(sale.totalBags)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatMoney(sale.subtotal)}</dd>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">− {formatMoney(sale.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-[17px] font-bold text-slate-900">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatMoney(sale.total)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Paid</dt>
                <dd className="tabular-nums">{formatMoney(sale.amountPaid)}</dd>
              </div>
              {sale.due > 0 && (
                <div className="flex justify-between font-semibold text-amber-700">
                  <dt>Balance due</dt>
                  <dd className="tabular-nums">{formatMoney(sale.due)}</dd>
                </div>
              )}
            </dl>
          </div>

          <p className="border-t border-dashed border-slate-200 pt-5 text-center text-[12.5px] text-slate-400">Thank you for choosing Rupa Feeds.</p>
        </div>
      </Card>

      <Modal
        open={payOpen}
        onClose={() => !payBusy && setPayOpen(false)}
        title="Record a payment"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayOpen(false)} disabled={payBusy}>
              Cancel
            </Button>
            <Button onClick={() => void pay()} loading={payBusy}>
              Save payment
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void pay();
          }}
          className="space-y-4"
        >
          <p className="text-[14px] text-slate-600">
            Balance due on {sale.billNo}: <strong className="text-slate-900">{formatMoney(sale.due)}</strong>
          </p>
          <TextInput label="Amount received" name="amount" inputMode="decimal" prefix="₹" autoFocus value={amount} onChange={(v) => setAmount(v.replace(/[^\d.]/g, ""))} error={payErr} />
          <button type="button" className="text-[13px] font-semibold text-pond-700 hover:underline" onClick={() => setAmount(String(sale.due))}>
            Full balance ({formatMoney(sale.due)})
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={delOpen}
        title="Delete this bill?"
        busy={delBusy}
        onClose={() => setDelOpen(false)}
        onConfirm={() => void remove()}
        body={
          <>
            Bill <strong>{sale.billNo}</strong> for {sale.customerName} ({formatMoney(sale.total)}) will be removed from sales and reports. This can't be undone.
          </>
        }
      />
    </div>
  );
}
