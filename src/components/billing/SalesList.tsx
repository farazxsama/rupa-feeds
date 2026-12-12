"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, ReceiptText, Search } from "lucide-react";
import { api, errorMessage } from "@/components/admin/api";
import { Badge, Button, Card, EmptyState, Notice, PageHeader, Skeleton, inputCls } from "@/components/admin/ui";
import { useBillingMeta } from "./useBillingMeta";
import { StatTile } from "./StatTile";
import { PAYMENT_MODES, formatDay, formatMoney, formatNumber, formatPhone, paymentLabel, type SalesPage } from "@/lib/billing/shared";

const addDays = (ymd: string, d: number) => new Date(Date.parse(ymd) + d * 86400000).toISOString().slice(0, 10);

type Range = "today" | "yesterday" | "7d" | "month" | "all" | "custom";
const RANGES: { id: Range; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "Last 7 days" },
  { id: "month", label: "This month" },
  { id: "all", label: "All time" },
  { id: "custom", label: "Custom" },
];

function rangeDates(r: Range, today: string, custom: { from: string; to: string }) {
  switch (r) {
    case "today":
      return { from: today, to: today };
    case "yesterday":
      return { from: addDays(today, -1), to: addDays(today, -1) };
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "month":
      return { from: `${today.slice(0, 8)}01`, to: today };
    case "all":
      return { from: "", to: "" };
    default:
      return custom;
  }
}

export default function SalesList() {
  const router = useRouter();
  const { meta, error: metaError, reload } = useBillingMeta();
  const [range, setRange] = useState<Range>("today");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [branch, setBranch] = useState("");
  const [mode, setMode] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SalesPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const params = useMemo(() => {
    if (!meta) return null;
    const { from, to } = rangeDates(range, meta.today, custom);
    const p = new URLSearchParams();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (branch) p.set("branch", branch);
    if (mode) p.set("mode", mode);
    if (dueOnly) p.set("due", "1");
    if (debouncedQ) p.set("q", debouncedQ);
    return p;
  }, [meta, range, custom, branch, mode, dueOnly, debouncedQ]);

  useEffect(() => setPage(1), [params]);

  const load = useCallback(async () => {
    if (!params) return;
    setLoading(true);
    try {
      const p = new URLSearchParams(params);
      p.set("page", String(page));
      setData(await api<SalesPage>(`/api/billing/sales?${p}`));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [params, page]);
  useEffect(() => {
    void load();
  }, [load]);

  if (metaError) {
    return (
      <Notice tone="error" title="Billing couldn't load" action={<Button variant="secondary" onClick={reload}>Try again</Button>}>
        {metaError}
      </Notice>
    );
  }

  const isSuper = meta?.user.role === "super_admin";
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div>
      <PageHeader
        eyebrow={isSuper ? "All branches" : meta?.user.branchName ?? "Billing"}
        title="Bills & sales"
        description="Search, filter and open any bill. Totals below follow the filters."
        actions={
          <>
            {params && (
              <a href={`/api/billing/sales/export?${params}`} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[13.5px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)] ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
                <Download size={16} aria-hidden="true" /> Export CSV
              </a>
            )}
            <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => router.push("/billing")}>
              New bill
            </Button>
          </>
        }
      />

      {/* filters */}
      <Card className="mb-6 space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={range === r.id}
              onClick={() => {
                setRange(r.id);
                if (r.id === "custom" && meta && !custom.from) setCustom({ from: addDays(meta.today, -30), to: meta.today });
              }}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${range === r.id ? "bg-pond-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]">
          <label className="relative block">
            <span className="sr-only">Search bills</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, village or bill no." className={`${inputCls()} pl-10`} />
          </label>
          {range === "custom" && (
            <>
              <label className="block">
                <span className="sr-only">From</span>
                <input type="date" value={custom.from} max={custom.to || meta?.today} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={inputCls()} />
              </label>
              <label className="block">
                <span className="sr-only">To</span>
                <input type="date" value={custom.to} min={custom.from} max={meta?.today} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={inputCls()} />
              </label>
            </>
          )}
          {isSuper && (
            <select aria-label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)} className={inputCls()}>
              <option value="">All branches</option>
              {meta?.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
          <select aria-label="Payment mode" value={mode} onChange={(e) => setMode(e.target.value)} className={inputCls()}>
            <option value="">Any payment</option>
            {PAYMENT_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2.5 rounded-xl px-1 text-[13.5px] font-medium text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-pond-700" checked={dueOnly} onChange={(e) => setDueOnly(e.target.checked)} />
            Only with balance due
          </label>
        </div>
      </Card>

      {/* totals */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Bills" value={data ? formatNumber(data.totals.bills) : null} />
        <StatTile label="Bags sold" value={data ? formatNumber(data.totals.bags) : null} />
        <StatTile label="Sales" value={data ? formatMoney(data.totals.amount) : null} accent />
        <StatTile label="Collected" value={data ? formatMoney(data.totals.paid) : null} />
        <StatTile label="Balance due" value={data ? formatMoney(data.totals.due) : null} warn={!!data && data.totals.due > 0} />
      </div>

      {error ? (
        <Notice tone="error" title="Couldn't load bills" action={<Button variant="secondary" onClick={() => void load()}>Retry</Button>}>
          {error}
        </Notice>
      ) : !data ? (
        <Card className="space-y-3 p-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </Card>
      ) : data.rows.length === 0 ? (
        <EmptyState
          icon={<ReceiptText size={28} />}
          title="No bills match"
          action={
            <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => router.push("/billing")}>
              Create a bill
            </Button>
          }
        >
          Try another date range or clear the search.
        </EmptyState>
      ) : (
        <Card className={`overflow-hidden transition-opacity ${loading ? "opacity-60" : ""}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13.5px]">
              <thead className="bg-slate-50/80 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">Bill</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Feed</th>
                  {isSuper && <th className="px-4 py-3">Branch</th>}
                  <th className="px-4 py-3 text-right">Bags</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((r) => (
                  <tr key={r.id} className="cursor-pointer transition-colors hover:bg-pond-100/30" onClick={() => router.push(`/billing/sales/${r.id}`)}>
                    <td className="px-5 py-3.5">
                      <Link href={`/billing/sales/${r.id}`} className="font-semibold text-slate-900 hover:text-pond-700" onClick={(e) => e.stopPropagation()}>
                        {r.billNo}
                      </Link>
                      <p className="text-[12.5px] text-slate-500">{formatDay(r.saleDate)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{r.customerName}</p>
                      <p className="text-[12.5px] text-slate-500">
                        {formatPhone(r.customerPhone)}
                        {r.customerVillage && ` · ${r.customerVillage}`}
                      </p>
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-3.5 text-slate-600" title={r.itemsSummary}>
                      {r.itemsSummary}
                    </td>
                    {isSuper && <td className="px-4 py-3.5 text-slate-600">{r.branchName}</td>}
                    <td className="px-4 py-3.5 text-right tabular-nums text-slate-900">{formatNumber(r.totalBags)}</td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">{formatMoney(r.total)}</td>
                    <td className="px-5 py-3.5">
                      <span className="mr-1.5 text-slate-600">{paymentLabel(r.paymentMode)}</span>
                      {r.due > 0 ? <Badge tone="amber">Due {formatMoney(r.due)}</Badge> : <Badge tone="green">Paid</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-[13px] text-slate-500">
            <span>
              {formatNumber(data.total)} bill{data.total === 1 ? "" : "s"} · page {data.page} of {pages}
            </span>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} icon={<ChevronLeft size={14} aria-hidden="true" />}>
                Previous
              </Button>
              <Button size="sm" variant="secondary" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
