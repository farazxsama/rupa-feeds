"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Pencil, Plus, Repeat2 } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Badge, Button, Card, FormSkeleton, Modal, Notice } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { StatTile } from "./StatTile";
import { formatDay, formatMoney, formatNumber, formatPhone, paymentLabel, type CustomerSummary, type Sale } from "@/lib/billing/shared";

/** A customer's details and full purchase history (branch-scoped for staff). */
export default function CustomerProfile({ id }: { id: number }) {
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState<{ customer: CustomerSummary; sales: Sale[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", village: "", notes: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<{ customer: CustomerSummary; sales: Sale[] }>(`/api/billing/customers/${id}`));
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

  if (error) {
    return (
      <Notice tone="error" title="Couldn't open this customer" action={<Link href="/billing/customers" className="text-sm font-semibold underline">Back to customers</Link>}>
        {error}
      </Notice>
    );
  }
  if (!data) return <FormSkeleton rows={4} />;
  const { customer: c, sales } = data;

  return (
    <div>
      <Link href="/billing/customers" className="mb-5 inline-flex items-center gap-2 text-[13.5px] font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} aria-hidden="true" /> Customers
      </Link>

      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 font-display text-xl font-bold text-pond-950">
            {c.name.charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.01em] text-slate-900">{c.name}</h1>
            <p className="text-[14px] text-slate-500">
              <a href={`tel:+91${c.phone}`} className="hover:text-pond-700">
                {formatPhone(c.phone)}
              </a>
              {c.village && ` · ${c.village}`} · customer since {formatDay(c.createdAt.slice(0, 10))}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<Pencil size={15} aria-hidden="true" />}
            onClick={() => {
              setForm({ name: c.name, phone: c.phone, village: c.village, notes: c.notes });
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

      {c.notes && <p className="mb-6 rounded-2xl bg-gold-200/40 px-4 py-3 text-[14px] text-slate-700">📝 {c.notes}</p>}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Bills" value={formatNumber(c.bills)} sub={c.lastPurchase ? `Last on ${formatDay(c.lastPurchase)}` : "No bills yet"} />
        <StatTile label="Bags bought" value={formatNumber(c.bags)} />
        <StatTile label="Total spent" value={formatMoney(c.spent)} accent />
        <StatTile label="Balance due" value={formatMoney(c.due)} warn={c.due > 0} />
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-900">Purchase history</h2>
        </div>
        {sales.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-slate-500">No bills yet{c.bills === 0 ? " at this branch" : ""}.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {sales.map((s) => (
              <li key={s.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[140px_minmax(0,1fr)_auto] sm:items-center">
                <div>
                  <Link href={`/billing/sales/${s.id}`} className="font-semibold text-slate-900 hover:text-pond-700">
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
                    <p className="text-[12px] text-slate-500">{paymentLabel(s.paymentMode)}</p>
                  </div>
                  {s.due > 0 && <Badge tone="amber">Due {formatMoney(s.due)}</Badge>}
                  <Button size="sm" variant="ghost" icon={<Repeat2 size={14} aria-hidden="true" />} onClick={() => router.push(`/billing?repeat=${s.id}`)}>
                    Repeat
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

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
          <TextInput label="Phone" name="phone" inputMode="tel" prefix="+91" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={errs.phone} />
          <TextInput label="Village / area" optional name="village" className="sm:col-span-2" value={form.village} onChange={(v) => setForm({ ...form, village: v })} />
          <TextInput label="Notes" optional name="notes" className="sm:col-span-2" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} hint="Shown at the counter whenever this customer is selected." />
          <button type="submit" hidden aria-hidden="true" />
        </form>
      </Modal>
    </div>
  );
}
