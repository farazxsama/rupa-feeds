"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Users } from "lucide-react";
import { api, errorMessage } from "@/components/admin/api";
import { Badge, Button, Card, EmptyState, Notice, PageHeader, Skeleton, inputCls } from "@/components/admin/ui";
import { useBillingMeta } from "./useBillingMeta";
import { formatDay, formatMoney, formatNumber, formatPhone, type CustomerSummary } from "@/lib/billing/shared";

/** Customer search: name, village or phone → purchase totals and quick "new bill". */
export default function CustomersList() {
  const router = useRouter();
  const { meta } = useBillingMeta();
  const [q, setQ] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [branch, setBranch] = useState("");
  const [rows, setRows] = useState<CustomerSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ limit: "100" });
      if (q.trim()) p.set("q", q.trim());
      if (dueOnly) p.set("due", "1");
      if (branch) p.set("branch", branch);
      setRows(await api<CustomerSummary[]>(`/api/billing/customers?${p}`));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [q, dueOnly, branch]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  const isSuper = meta?.user.role === "super_admin";

  return (
    <div>
      <PageHeader
        eyebrow={isSuper ? "All branches" : meta?.user.branchName ?? "Billing"}
        title="Customers"
        description="Find a customer by name, village or phone number to see everything they bought and what they still owe."
      />
      <Card className="mb-6 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
          <label className="relative block">
            <span className="sr-only">Search customers</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, village or phone" className={`${inputCls()} pl-10`} />
          </label>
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
          <label className="flex items-center gap-2.5 px-1 text-[13.5px] font-medium text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-pond-700" checked={dueOnly} onChange={(e) => setDueOnly(e.target.checked)} />
            Only with balance due
          </label>
        </div>
      </Card>

      {error ? (
        <Notice tone="error" title="Couldn't load customers" action={<Button variant="secondary" onClick={() => void load()}>Retry</Button>}>
          {error}
        </Notice>
      ) : !rows ? (
        <Card className="space-y-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </Card>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Users size={28} />} title={q ? "No customer found" : "No customers yet"}>
          {q ? "Check the spelling or search by phone number. New customers are added automatically when you save their first bill." : "Customers appear here after their first bill."}
        </EmptyState>
      ) : (
        <Card className={`overflow-hidden transition-opacity ${loading ? "opacity-60" : ""}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13.5px]">
              <thead className="bg-slate-50/80 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-4 py-3 text-right">Bills</th>
                  <th className="px-4 py-3 text-right">Bags</th>
                  <th className="px-4 py-3 text-right">Total spent</th>
                  <th className="px-4 py-3">Last purchase</th>
                  <th className="px-5 py-3 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((c) => (
                  <tr key={c.id} className="cursor-pointer hover:bg-pond-100/30" onClick={() => router.push(`/billing/customers/${c.id}`)}>
                    <td className="px-5 py-3.5">
                      <Link href={`/billing/customers/${c.id}`} onClick={(e) => e.stopPropagation()} className="font-semibold text-slate-900 hover:text-pond-700">
                        {c.name}
                      </Link>
                      <p className="text-[12.5px] text-slate-500">
                        {formatPhone(c.phone)}
                        {c.village && ` · ${c.village}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{formatNumber(c.bills)}</td>
                    <td className="px-4 py-3.5 text-right tabular-nums">{formatNumber(c.bags)}</td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatMoney(c.spent)}
                      {c.due > 0 && (
                        <span className="ml-2">
                          <Badge tone="amber">Due {formatMoney(c.due)}</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{formatDay(c.lastPurchase)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Plus size={13} aria-hidden="true" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/billing?customer=${c.id}`);
                        }}
                      >
                        New bill
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
