"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, HandCoins, Pencil, Plus, Repeat2, Wallet } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Badge, Button, Card, ConfirmDialog, FormSkeleton, InfoTip, Modal, Notice } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { StatTile } from "./StatTile";
import { PhotoUpload } from "./controls";
import { LedgerTable } from "./LedgerTable";
import { PaymentModal, type PaymentDraft } from "./PaymentModal";
import { useBillingMeta } from "./useBillingMeta";
import { interestMethodShort, formatDay, formatMoney, formatNumber, formatPhone, paymentLabel, type CustomerCredit, type CustomerSummary, type Sale } from "@/lib/billing/shared";

type Data = { customer: CustomerSummary; sales: Sale[]; credit: CustomerCredit };

/** A customer's details, credit account and full purchase history (branch-scoped for staff). */
export default function CustomerProfile({ id }: { id: number }) {
  const router = useRouter();
  const toast = useToast();
  const { meta } = useBillingMeta();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", village: "", photo: "", notes: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState<PaymentDraft | null>(null);
  const [delPayment, setDelPayment] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Data>(`/api/billing/customers/${id}`));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setErrs({});
    try {
      await api(`/api/billing/customers/${id}`, { method: "PUT", body: form });
      toast.success("Customer updated", "Old bills keep the details they were printed with.");
      setEditOpen(false);
      await load();
    } catch (e) {
      if (e instanceof AdminApiError) setErrs(e.fields);
      toast.error("Not saved", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const removePayment = async () => {
    if (!delPayment) return;
    try {
      await api(`/api/billing/payments/${delPayment}`, { method: "DELETE" });
      toast.success("Payment removed");
      await load();
    } catch (e) {
      toast.error("Not removed", errorMessage(e));
    } finally {
      setDelPayment(null);
    }
  };

  if (error) {
    return (
      <Notice tone="error" title="Couldn't open this customer" action={<Link href="/billing/customers" className="text-sm font-semibold underline">Back to customers</Link>}>
        {error}
      </Notice>
    );
  }
  if (!data) return <FormSkeleton rows={4} />;
  const { customer: c, sales, credit } = data;
  const payments = sales.flatMap((s) => s.payments);
  const today = meta?.today ?? new Date().toISOString().slice(0, 10);
  const hasCredit = credit.history.length > 0;

  return (
    <div>
      <Link href="/billing/customers" className="mb-5 inline-flex items-center gap-2 text-[13.5px] font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} aria-hidden="true" /> Customers
      </Link>

      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          {c.photo ? (
            <img src={c.photo} alt={c.name} className="h-16 w-16 flex-none rounded-2xl object-cover ring-1 ring-slate-200" />
          ) : (
            <span className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl bg-zinc-900 text-2xl font-semibold text-white">{c.name.charAt(0).toUpperCase()}</span>
          )}
          <div>
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.01em] text-slate-900">{c.name}</h1>
            <p className="text-[14px] text-slate-500">
              {c.phone ? (
                <a href={`tel:+91${c.phone}`} className="hover:text-dash-700">
                  {formatPhone(c.phone)}
                </a>
              ) : (
                "No phone"
              )}
              {c.village && ` · ${c.village}`} · customer since {formatDay(c.createdAt.slice(0, 10))}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {credit.outstanding > 0 && (
            <Button variant="secondary" icon={<HandCoins size={16} aria-hidden="true" />} onClick={() => setPayment({ amount: "", paidOn: today, mode: "cash", note: "" })}>
              Receive payment
            </Button>
          )}
          <Button
            variant="secondary"
            icon={<Pencil size={15} aria-hidden="true" />}
            onClick={() => {
              setForm({ name: c.name, phone: c.phone, village: c.village, photo: c.photo, notes: c.notes });
              setErrs({});
              setEditOpen(true);
            }}
          >
            Edit details
          </Button>
          <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => router.push(`/billing?customer=${c.id}`)}>
            New bill
          </Button>
        </div>
      </div>

      {c.notes && <p className="mb-6 rounded-2xl bg-amber-50 px-4 py-3 text-[14px] text-slate-700 ring-1 ring-amber-100">📝 {c.notes}</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Bills" value={formatNumber(c.bills)} sub={c.lastPurchase ? `Last on ${formatDay(c.lastPurchase)}` : "No bills yet"} />
        <StatTile label="Bags bought" value={formatNumber(c.bags)} />
        <StatTile label="Total spent" value={formatMoney(c.spent)} accent />
        <StatTile label="Outstanding" value={formatMoney(credit.outstanding)} warn={credit.outstanding > 0} sub={credit.interestCharged > 0 ? "incl. interest" : undefined} />
      </div>

      {hasCredit && (
        <Card className="mb-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Wallet size={17} className="text-dash-700" aria-hidden="true" /> Credit history
              <InfoTip label="About credit history">
                Every bill that wasn&apos;t fully paid at the counter, with each payment and each month&apos;s interest. &ldquo;Receive payment&rdquo; splits the money over the open bills, oldest first (interest first,
                then the balance).
              </InfoTip>
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-px bg-slate-100 lg:grid-cols-4">
            {[
              { label: "Credit purchases", value: credit.creditPurchases },
              { label: "Payments received", value: credit.paymentsReceived, good: true },
              { label: "Interest charged", value: credit.interestCharged },
              { label: "Remaining outstanding", value: credit.outstanding, warn: credit.outstanding > 0 },
            ].map((t) => (
              <div key={t.label} className={`px-5 py-4 ${t.warn ? "bg-amber-50" : "bg-white"}`}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">{t.label}</p>
                <p className={`mt-1 text-[19px] font-bold tabular-nums ${t.warn ? "text-amber-800" : t.good ? "text-emerald-700" : "text-slate-900"}`}>{formatMoney(t.value)}</p>
              </div>
            ))}
          </div>
          <LedgerTable
            showBill
            entries={[...credit.history].reverse()}
            payments={payments}
            canDelete={meta?.user.role === "super_admin"}
            onEdit={(p) => setPayment({ id: p.id, amount: String(p.amount), paidOn: p.paidOn, mode: p.mode, note: p.note })}
            onDelete={(pid) => setDelPayment(pid)}
          />
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">Purchase history</h2>
        </div>
        {sales.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-slate-500">No bills yet{c.bills === 0 ? " at this branch" : ""}.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {sales.map((s) => (
              <li key={s.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center">
                <div>
                  <Link href={`/billing/sales/${s.id}`} className="font-semibold text-slate-900 hover:text-dash-700">
                    {s.billNo}
                  </Link>
                  <p className="text-[12.5px] text-slate-500">
                    {formatDay(s.saleDate)} · {s.branchName}
                  </p>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {s.items.map((i, k) => (
                    <li key={k} className="rounded-lg bg-slate-50 px-2.5 py-1 text-[12.5px] text-slate-700 ring-1 ring-slate-100">
                      {i.productName} <span className="text-slate-400">×</span> <strong>{i.bags}</strong> <span className="text-slate-400">@ {formatMoney(i.rate)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-3 sm:justify-end">
                  <div className="text-right">
                    <p className="font-semibold tabular-nums text-slate-900">{formatMoney(s.total)}</p>
                    <p className="text-[12px] text-slate-500">
                      {paymentLabel(s.paymentMode)}
                      {s.interestRate > 0 && ` · ${s.interestRate}%/mo ${interestMethodShort(s.interestMethod)}`}
                    </p>
                  </div>
                  {s.credit.outstanding > 0 && <Badge tone="amber">Due {formatMoney(s.credit.outstanding)}</Badge>}
                  <Button size="sm" variant="ghost" icon={<Repeat2 size={14} aria-hidden="true" />} onClick={() => router.push(`/billing?repeat=${s.id}`)}>
                    Repeat
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PaymentModal
        draft={payment}
        onClose={() => setPayment(null)}
        today={today}
        title={payment?.id ? "Edit payment" : `Payment from ${c.name}`}
        context={
          payment?.id ? (
            <>Change the amount, date or mode. Interest and balances are recalculated.</>
          ) : (
            <>
              Outstanding: <strong className="text-slate-900">{formatMoney(credit.outstanding)}</strong>. The payment is applied to the oldest bills first.
            </>
          )
        }
        fullAmount={payment?.id ? undefined : credit.outstanding}
        onSave={async (d) => {
          const body = { amount: d.amount, paidOn: d.paidOn, mode: d.mode, note: d.note };
          if (d.id) {
            await api(`/api/billing/payments/${d.id}`, { method: "PUT", body });
            toast.success("Payment updated");
          } else {
            const r = await api<{ bills: string[] }>(`/api/billing/customers/${id}/payment`, { method: "POST", body });
            toast.success("Payment recorded", r.bills.length ? `Applied to ${r.bills.join(", ")}` : undefined);
          }
          await load();
        }}
      />

      <ConfirmDialog
        open={delPayment !== null}
        title="Remove this payment?"
        onClose={() => setDelPayment(null)}
        onConfirm={() => void removePayment()}
        body={<>The bill&apos;s balance and interest will be recalculated without it.</>}
      />

      <Modal
        open={editOpen}
        onClose={() => !busy && setEditOpen(false)}
        title="Edit customer"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void save()} loading={busy}>
              Save
            </Button>
          </>
        }
      >
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <TextInput label="Name" name="name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} error={errs.name} />
          <TextInput label="Phone" optional name="phone" inputMode="tel" prefix="+91" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={errs.phone} />
          <TextInput label="Village / area" optional name="village" className="sm:col-span-2" value={form.village} onChange={(v) => setForm({ ...form, village: v })} />
          <div className="sm:col-span-2">
            <PhotoUpload value={form.photo} onChange={(url) => setForm({ ...form, photo: url })} error={errs.photo} />
          </div>
          <TextInput label="Notes" optional name="notes" className="sm:col-span-2" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} hint="Shown at the counter whenever this customer is selected." />
          <button type="submit" hidden aria-hidden="true" />
        </form>
      </Modal>
    </div>
  );
}
