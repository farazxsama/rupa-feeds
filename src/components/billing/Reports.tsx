"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Package, ReceiptText, Wallet } from "lucide-react";
import { api, errorMessage } from "@/components/admin/api";
import { Badge, Button, Card, Notice, PageHeader, inputCls } from "@/components/admin/ui";
import { DashboardSkeleton } from "@/components/admin/skeletons";
import { useBillingMeta } from "./useBillingMeta";
import { StatTile } from "./StatTile";
import { formatDay, formatMoney, formatNumber, formatPhone, type BillingStats } from "@/lib/billing/shared";

/** Billing reports: today, this month, last 30 days, branches (super admin), top feeds and balances due. */
export default function Reports() {
  const { meta } = useBillingMeta();
  const [branch, setBranch] = useState("");
  const [stats, setStats] = useState<BillingStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setStats(await api<BillingStats>(`/api/billing/stats${branch ? `?branch=${branch}` : ""}`));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [branch]);
  useEffect(() => {
    void load();
  }, [load]);

  const isSuper = meta?.user.role === "super_admin";

  return (
    <div>
      <PageHeader
        eyebrow={isSuper ? (branch ? meta?.branches.find((b) => String(b.id) === branch)?.name : "All branches") : meta?.user.branchName ?? "Billing"}
        title="Reports"
        description={meta ? `Figures up to ${formatDay(meta.today)}.` : undefined}
        actions={
          isSuper ? (
            <select aria-label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)} className={`${inputCls()} w-56`}>
              <option value="">All branches</option>
              {meta?.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {error ? (
        <Notice tone="error" title="Couldn't load reports" action={<Button variant="secondary" onClick={() => void load()}>Retry</Button>}>
          {error}
        </Notice>
      ) : !stats ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Today's sales" value={formatMoney(stats.today.amount)} sub={`${formatNumber(stats.today.bills)} bills · ${formatNumber(stats.today.bags)} bags`} accent icon={<ReceiptText size={17} />} />
            <StatTile label="Collected today" value={formatMoney(stats.today.paid)} sub={stats.today.due > 0 ? `${formatMoney(stats.today.due)} on credit` : "Nothing on credit"} icon={<Wallet size={17} />} />
            <StatTile label="This month" value={formatMoney(stats.month.amount)} sub={`${formatNumber(stats.month.bills)} bills`} icon={<CalendarDays size={17} />} />
            <StatTile label="Bags this month" value={formatNumber(stats.month.bags)} sub={`${formatMoney(stats.month.due)} still due`} icon={<Package size={17} />} />
          </div>

          <Card className="p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">Sales, last 30 days</h2>
              <p className="text-[13px] text-slate-500">
                {formatMoney(stats.daily.reduce((a, d) => a + d.amount, 0))} · {formatNumber(stats.daily.reduce((a, d) => a + d.bags, 0))} bags
              </p>
            </div>
            <DailyBars data={stats.daily} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {isSuper && !branch && stats.byBranch.length > 0 && (
              <Card className="overflow-hidden lg:col-span-2">
                <h2 className="border-b border-slate-100 px-5 py-4 font-display text-base font-bold text-slate-900">Branches this month</h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-[13.5px]">
                    <thead className="bg-slate-50/80 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Branch</th>
                        <th className="px-4 py-3 text-right">Bills</th>
                        <th className="px-4 py-3 text-right">Bags</th>
                        <th className="px-4 py-3 text-right">Sales</th>
                        <th className="px-4 py-3 text-right">Collected</th>
                        <th className="px-5 py-3 text-right">Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.byBranch.map((b) => (
                        <tr key={b.branchId}>
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            <button type="button" className="hover:text-pond-700" onClick={() => setBranch(String(b.branchId))}>
                              {b.branchName}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatNumber(b.bills)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatNumber(b.bags)}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">{formatMoney(b.amount)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatMoney(b.paid)}</td>
                          <td className={`px-5 py-3 text-right tabular-nums ${b.due > 0 ? "font-semibold text-amber-700" : ""}`}>{formatMoney(b.due)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            <Card className="p-5 sm:p-6">
              <h2 className="mb-4 font-display text-base font-bold text-slate-900">Top feeds this month</h2>
              {stats.topProducts.length === 0 ? (
                <p className="text-[14px] text-slate-500">No sales this month yet.</p>
              ) : (
                <ul className="space-y-3.5">
                  {stats.topProducts.map((p) => {
                    const max = stats.topProducts[0].bags || 1;
                    return (
                      <li key={p.productName}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13.5px]">
                          <span className="truncate font-medium text-slate-900">{p.productName}</span>
                          <span className="flex-none tabular-nums text-slate-500">
                            {formatNumber(p.bags)} bags · {formatMoney(p.amount)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100">
                          <div className="h-2 rounded-full bg-pond-500" style={{ width: `${Math.max(3, (p.bags / max) * 100)}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card className="p-5 sm:p-6">
              <h2 className="mb-4 font-display text-base font-bold text-slate-900">Highest balances due</h2>
              {stats.dueCustomers.length === 0 ? (
                <p className="text-[14px] text-slate-500">Nobody owes anything. 🎉</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {stats.dueCustomers.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                      <Link href={`/billing/customers/${c.id}`} className="min-w-0 hover:text-pond-700">
                        <span className="block truncate text-[14px] font-semibold text-slate-900">{c.name}</span>
                        <span className="block text-[12.5px] text-slate-500">{formatPhone(c.phone)}</span>
                      </Link>
                      <Badge tone="amber">{formatMoney(c.due)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">Latest bills</h2>
              <Link href="/billing/sales" className="text-[13px] font-semibold text-pond-700 hover:underline">
                All bills
              </Link>
            </div>
            {stats.recent.length === 0 ? (
              <p className="px-5 py-8 text-center text-[14px] text-slate-500">No bills yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {stats.recent.map((s) => (
                  <li key={s.id}>
                    <Link href={`/billing/sales/${s.id}`} className="grid gap-1 px-5 py-3 hover:bg-pond-100/30 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                      <span className="font-semibold text-slate-900">{s.billNo}</span>
                      <span className="truncate text-[13.5px] text-slate-600">
                        {s.customerName} · {s.itemsSummary}
                      </span>
                      <span className="text-[13.5px] font-semibold tabular-nums text-slate-900">{formatMoney(s.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

/** One series, one hue: thin bars anchored to the baseline, hover tooltip, table for screen readers. */
function DailyBars({ data }: { data: BillingStats["daily"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.amount), 1);
  const h = hover === null ? null : data[hover];
  return (
    <div>
      <div className="relative">
        <div className="flex h-44 items-end gap-[2px] border-b border-slate-200" aria-hidden="true">
          {data.map((d, i) => (
            <div key={d.date} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div
                className={`w-full rounded-t-[4px] transition-colors ${d.amount ? (hover === i ? "bg-pond-700" : "bg-pond-500") : "bg-slate-200"}`}
                style={{ height: d.amount ? `${Math.max(2, (d.amount / max) * 100)}%` : "2px" }}
              />
            </div>
          ))}
        </div>
        {h && hover !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-slate-900 px-3 py-2 text-[12px] text-white shadow-lg"
            style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}
          >
            <p className="font-semibold">{formatDay(h.date)}</p>
            <p className="tabular-nums text-white/80">
              {formatMoney(h.amount)} · {formatNumber(h.bags)} bags
            </p>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-[11.5px] text-slate-400" aria-hidden="true">
        <span>{formatDay(data[0]?.date)}</span>
        <span>Max {formatMoney(max)}</span>
        <span>{formatDay(data[data.length - 1]?.date)}</span>
      </div>
      <table className="sr-only">
        <caption>Daily sales for the last 30 days</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Sales</th>
            <th>Bags</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{formatDay(d.date)}</td>
              <td>{formatMoney(d.amount)}</td>
              <td>{d.bags}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
