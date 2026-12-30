"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Download, HandCoins, Hash, Pencil, Percent, Printer, Repeat2, Trash2, UserRound } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Badge, Button, Card, ConfirmDialog, FormSkeleton, InfoTip, Modal, Notice } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { useBillingMeta } from "./useBillingMeta";
import { BillDocument } from "./BillDocument";
import { PaymentModal, type PaymentDraft } from "./PaymentModal";
import { LedgerTable } from "./LedgerTable";
import { downloadPdf } from "./pdf";
import { BRANDS, INTEREST_METHODS, creditLedger, interestMethodShort, formatDay, formatMoney, formatPhone, type Sale } from "@/lib/billing/shared";

/** One bill: printable / downloadable bill of supply + actions + payment and interest ledger. */
export default function BillView({ id, autoPrint }: { id: number; autoPrint?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { meta } = useBillingMeta();
  const [sale, setSale] = useState<Sale | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentDraft | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  const [delPayment, setDelPayment] = useState<number | null>(null);
  const [noOpen, setNoOpen] = useState(false);
  const [billNo, setBillNo] = useState("");
  const [noErr, setNoErr] = useState<string | undefined>();
  const [noBusy, setNoBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const printed = useRef(false);
  const docRef = useRef<HTMLDivElement>(null);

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
      setTimeout(() => window.print(), 400);
    }
  }, [autoPrint, sale, meta]);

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

  const removePayment = async () => {
    if (!delPayment) return;
    try {
      setSale(await api<Sale>(`/api/billing/payments/${delPayment}`, { method: "DELETE" }));
      toast.success("Payment removed");
    } catch (e) {
      toast.error("Not removed", errorMessage(e));
    } finally {
      setDelPayment(null);
    }
  };

  const saveBillNo = async () => {
    setNoBusy(true);
    setNoErr(undefined);
    try {
      setSale(await api<Sale>(`/api/billing/sales/${id}`, { method: "PATCH", body: { billNo } }));
      toast.success("Bill number changed");
      setNoOpen(false);
    } catch (e) {
      setNoErr(e instanceof AdminApiError ? e.fields.billNo || e.message : errorMessage(e));
    } finally {
      setNoBusy(false);
    }
  };

  const download = async () => {
    if (!docRef.current || !sale) return;
    setPdfBusy(true);
    try {
      await downloadPdf(docRef.current, `${sale.billNo.replace(/[^\w.-]+/g, "_")}.pdf`);
    } catch (e) {
      toast.error("Couldn't create the PDF", e instanceof Error ? e.message : "Please use Print → Save as PDF instead.");
    } finally {
      setPdfBusy(false);
    }
  };

  if (error) {
    return (
      <Notice tone="error" title="Couldn't open this bill" action={<Link href="/billing/sales" className="text-sm font-semibold underline">Back to bills</Link>}>
        {error}
      </Notice>
    );
  }
  if (!sale || !meta) return <FormSkeleton rows={4} />;

  const branch = meta.branches.find((b) => b.id === sale.branchId);
  const isSuper = meta.user.role === "super_admin";
  const c = sale.credit;
  const hasLedger = c.credit > 0 || sale.payments.length > 0;
  /** Only credit bills can be changed after they're made; paid bills are final. */
  const canEdit = sale.paymentMode === "credit";
  const lastPayment = sale.payments.length ? sale.payments.reduce((a, p) => (p.paidOn > a.paidOn ? p : a)) : null;
  const balanceOn = (date: string) =>
    creditLedger({ saleDate: sale.saleDate, total: sale.total, initialPaid: sale.initialPaid, ratePct: sale.interestRate, method: sale.interestMethod, payments: sale.payments, asOf: date }).outstanding;

  return (
    <div className="mx-auto max-w-[880px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/billing/sales" className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-slate-500 hover:text-slate-900">
          <ArrowLeft size={16} aria-hidden="true" /> All bills
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Repeat2 size={16} aria-hidden="true" />} onClick={() => router.push(`/billing?repeat=${sale.id}`)}>
            Repeat
          </Button>
          {canEdit && (
            <Button variant="secondary" icon={<Pencil size={15} aria-hidden="true" />} onClick={() => router.push(`/billing/sales/${sale.id}/edit`)}>
              Edit
            </Button>
          )}
          {isSuper && (
            <Button variant="ghost" className="!text-red-600 hover:!bg-red-50" icon={<Trash2 size={15} aria-hidden="true" />} onClick={() => setDelOpen(true)}>
              Delete
            </Button>
          )}
          <Button variant="secondary" loading={pdfBusy} icon={<Download size={16} aria-hidden="true" />} onClick={() => void download()}>
            Download PDF
          </Button>
          <Button icon={<Printer size={16} aria-hidden="true" />} onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>

      {/* quick facts (screen only) */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white px-4 py-3 text-[13px] text-slate-600 ring-1 ring-slate-200/80 print:hidden">
        <Link href={`/billing/customers/${sale.customerId}`} className="flex items-center gap-2.5 font-semibold text-slate-900 hover:text-dash-700">
          {sale.customerPhoto ? (
            <img src={sale.customerPhoto} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <UserRound size={17} aria-hidden="true" />
            </span>
          )}
          <span>
            {sale.customerName}
            <span className="block text-[12px] font-normal text-slate-500">{sale.customerPhone ? formatPhone(sale.customerPhone) : "No phone"}</span>
          </span>
        </Link>
        <Badge tone={sale.brand === "rk" ? "orange" : "teal"}>{BRANDS.find((b) => b.value === sale.brand)?.label}</Badge>
        {sale.paymentMode === "credit" && <Badge tone="violet">Credit{sale.interestRate > 0 ? ` · ${sale.interestRate}%/month · ${interestMethodShort(sale.interestMethod)}` : ""}</Badge>}
        {c.outstanding > 0 ? <Badge tone="amber">Due {formatMoney(c.outstanding)}</Badge> : <Badge tone="green">Paid in full</Badge>}
        <button
          type="button"
          onClick={() => {
            setBillNo(sale.billNo);
            setNoErr(undefined);
            setNoOpen(true);
          }}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <Hash size={14} aria-hidden="true" /> Change bill no.
        </button>
      </div>

      {/* credit: take a payment / mark as paid (screen only) */}
      {hasLedger && c.outstanding > 0 && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl bg-amber-50 px-5 py-4 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:gap-5 print:hidden">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-800">Balance due today</p>
            <p className="text-[24px] font-bold tabular-nums text-amber-950">{formatMoney(c.outstanding)}</p>
            <p className="text-[12.5px] text-amber-900/80">
              {c.interestDue > 0 ? `Bill ${formatMoney(c.principalDue)} + interest ${formatMoney(c.interestDue)}` : "No interest added yet"}
              {c.nextInterestOn && <> · next interest on {formatDay(c.nextInterestOn)}</>}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button variant="secondary" onClick={() => setPayment({ amount: "", paidOn: meta.today, mode: "cash", note: "" })}>
              Part payment
            </Button>
            <Button icon={<HandCoins size={16} aria-hidden="true" />} onClick={() => setPayment({ amount: "", paidOn: meta.today, mode: "cash", note: "", full: true })}>
              Mark as paid
            </Button>
          </div>
        </div>
      )}
      {sale.paymentMode === "credit" && c.outstanding <= 0 && lastPayment && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-5 py-3 text-[13.5px] font-semibold text-emerald-800 ring-1 ring-emerald-200 print:hidden">
          <CheckCircle2 size={17} aria-hidden="true" /> Paid in full on {formatDay(lastPayment.paidOn)}
          {c.interestPaid > 0 && <span className="font-normal text-emerald-700"> · incl. {formatMoney(c.interestPaid)} interest</span>}
        </div>
      )}

      <Card className="overflow-hidden print:rounded-none print:shadow-none print:ring-0">
        <BillDocument ref={docRef} sale={sale} branch={branch} settings={meta.settings} />
      </Card>

      <p className="mt-3 text-center text-[12px] text-slate-400 print:hidden">
        Billed by {sale.createdByName || "—"}
        {sale.updatedByName && sale.updatedByName !== sale.createdByName && <> · last change by {sale.updatedByName}</>}
      </p>

      {hasLedger && (
        <Card className="mt-6 overflow-hidden print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              <Percent size={16} className="text-dash-700" aria-hidden="true" /> Payments & interest
              <InfoTip label="How interest works">
                {INTEREST_METHODS.find((m) => m.value === sale.interestMethod)?.hint} A month's interest is due on its date, so a payment made that day includes it. A payment first clears interest, then the
                balance. Editing a payment or the bill recalculates everything.
              </InfoTip>
            </h2>
            {c.nextInterestOn && <span className="text-[12.5px] text-slate-500">Next interest on {formatDay(c.nextInterestOn)}</span>}
          </div>
          <div className="grid grid-cols-2 gap-px bg-slate-100 sm:grid-cols-4">
            {[
              { label: "On credit", value: formatMoney(c.credit) },
              { label: "Interest charged", value: formatMoney(c.interestCharged), sub: sale.interestRate ? `${sale.interestRate}% per month · ${interestMethodShort(sale.interestMethod)}` : "No interest" },
              { label: "Received later", value: formatMoney(c.paymentsTotal), sub: `${sale.payments.length} payment${sale.payments.length === 1 ? "" : "s"}` },
              { label: "Outstanding", value: formatMoney(c.outstanding), warn: c.outstanding > 0, sub: c.interestDue > 0 ? `incl. ${formatMoney(c.interestDue)} interest` : undefined },
            ].map((t) => (
              <div key={t.label} className={`px-5 py-4 ${t.warn ? "bg-amber-50" : "bg-white"}`}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">{t.label}</p>
                <p className={`mt-1 text-[19px] font-bold tabular-nums ${t.warn ? "text-amber-800" : "text-slate-900"}`}>{t.value}</p>
                {t.sub && <p className="text-[12px] text-slate-500">{t.sub}</p>}
              </div>
            ))}
          </div>
          <LedgerTable
            entries={c.entries}
            payments={sale.payments}
            canDelete={isSuper}
            onEdit={(p) => setPayment({ id: p.id, amount: String(p.amount), paidOn: p.paidOn, mode: p.mode, note: p.note })}
            onDelete={(pid) => setDelPayment(pid)}
          />
        </Card>
      )}

      <PaymentModal
        draft={payment}
        onClose={() => setPayment(null)}
        today={meta.today}
        minDate={sale.saleDate}
        context={
          payment?.id ? (
            <>Change the amount, date or mode of this payment. Interest and the balance are recalculated.</>
          ) : (
            <>
              Outstanding on {sale.billNo}: <strong className="text-slate-900">{formatMoney(c.outstanding)}</strong>
              {c.interestDue > 0 && <> (incl. {formatMoney(c.interestDue)} interest)</>}
            </>
          )
        }
        title={payment?.full ? "Mark the bill as paid" : undefined}
        fullAmountOn={payment?.id ? undefined : balanceOn}
        onSave={async (d) => {
          const body = { amount: d.amount, paidOn: d.paidOn, mode: d.mode, note: d.note };
          const next = d.id
            ? await api<Sale>(`/api/billing/payments/${d.id}`, { method: "PUT", body })
            : await api<Sale>(`/api/billing/sales/${id}/payment`, { method: "POST", body });
          setSale(next);
          toast.success(d.id ? "Payment updated" : "Payment recorded");
        }}
      />

      <Modal
        open={noOpen}
        onClose={() => !noBusy && setNoOpen(false)}
        title="Change bill number"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNoOpen(false)} disabled={noBusy}>
              Cancel
            </Button>
            <Button onClick={() => void saveBillNo()} loading={noBusy}>
              Save
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void saveBillNo();
          }}
        >
          <TextInput label="Bill number" name="billNo" autoFocus value={billNo} onChange={(v) => setBillNo(v.replace(/\s+/g, ""))} maxLength={32} error={noErr} hint="Letters, numbers, - / _ and . — must be different from every other bill." />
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
            Bill <strong>{sale.billNo}</strong> for {sale.customerName} ({formatMoney(sale.total)}) will be removed from sales and reports, with its payments. The bags go back into stock. This can&apos;t be undone.
          </>
        }
      />
      <ConfirmDialog
        open={delPayment !== null}
        title="Remove this payment?"
        onClose={() => setDelPayment(null)}
        onConfirm={() => void removePayment()}
        body={<>The balance and interest of {sale.billNo} will be recalculated without it.</>}
      />
    </div>
  );
}
