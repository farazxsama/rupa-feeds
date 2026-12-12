"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, FileText, Image as ImageIcon, Inbox, Layers, Mail, ReceiptText } from "lucide-react";
import { formatMoney, formatNumber, type BillingStats } from "@/lib/billing/shared";
import { COLLECTIONS, DOCS, DOC_KEYS } from "@/content/registry";
import type { CollectionName } from "@/content/types";
import { api, errorMessage } from "./api";
import { Badge, Button, Card, Notice, PageHeader, Skeleton, formatDate } from "./ui";

type DbStatus = { state: "not-configured"; message: string } | { state: "error"; code: string; message: string } | { state: "ready" };
type Stats = {
  collections: { name: CollectionName; label: string; total: number; active: number; usingDefaults: boolean; defaultCount: number }[];
  docs: { key: string; updatedAt: string | null; updatedBy: string | null }[];
  inquiries: { total: number; unread: number; recent: { id: number; name: string; email: string; subject: string; isRead: boolean; createdAt: string | null }[] };
  media: number;
};

export default function Dashboard({ username }: { username: string }) {
  const [data, setData] = useState<{ db: DbStatus; stats: Stats | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [billing, setBilling] = useState<BillingStats | null>(null);

  const load = useCallback(async () => {
    setError(null);
    api<BillingStats>("/api/billing/stats")
      .then(setBilling)
      .catch(() => setBilling(null));
    try {
      setData(await api(`/api/admin/stats`));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const stats = data?.stats;
  const saved = new Map(stats?.docs.map((d) => [d.key, d]) ?? []);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <PageHeader
        eyebrow="Content studio"
        title={`${greeting}, ${username}`}
        description="Update the website's text, images, products and lists. Changes go live as soon as you save."
        actions={
          <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Open website <ArrowRight size={14} aria-hidden="true" />
          </a>
        }
      />

      {billing && (
        <Link
          href="/billing/reports"
          className="group mb-6 flex flex-col gap-4 overflow-hidden rounded-2xl bg-[linear-gradient(160deg,#05058c_0%,#030360_100%)] p-5 text-white shadow-[0_12px_30px_-14px_rgba(5,5,140,0.6)] sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
              <ReceiptText size={20} className="text-gold-300" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300">Billing today · all branches</p>
              <p className="mt-0.5 font-display text-2xl font-bold tabular-nums">{formatMoney(billing.today.amount)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[13.5px] text-white/75">
            <span>{formatNumber(billing.today.bills)} bills</span>
            <span>{formatNumber(billing.today.bags)} bags</span>
            <span>This month {formatMoney(billing.month.amount)}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-white">
              Reports <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}

      {error && (
        <div className="mb-6">
          <Notice tone="error" title="Couldn't load the dashboard" action={<Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>}>
            {error}
          </Notice>
        </div>
      )}
      {data && data.db.state !== "ready" && (
        <div className="mb-6">
          <DbNotice db={data.db} />
        </div>
      )}

      {/* stat tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={<Inbox size={18} />} label="Unread messages" value={stats?.inquiries.unread} href="/admin/inquiries" loading={!data} accent={!!stats?.inquiries.unread} />
        <Stat icon={<Mail size={18} />} label="All messages" value={stats?.inquiries.total} href="/admin/inquiries" loading={!data} />
        <Stat icon={<Layers size={18} />} label="Products" value={stats?.collections.find((c) => c.name === "products")?.active} href="/admin/collections/products" loading={!data} />
        <Stat icon={<ImageIcon size={18} />} label="Media files" value={stats?.media} href="/admin/media" loading={!data} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Recent messages</h2>
            <Link href="/admin/inquiries" className="text-sm font-semibold text-pond-700 hover:underline">
              View all
            </Link>
          </div>
          {!data ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : stats && stats.inquiries.recent.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {stats.inquiries.recent.map((m) => (
                <li key={m.id}>
                  <Link href={`/admin/inquiries?open=${m.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className={`h-2 w-2 flex-none rounded-full ${m.isRead ? "bg-transparent" : "bg-pond-500"}`} aria-label={m.isRead ? undefined : "Unread"} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${m.isRead ? "text-slate-700" : "font-semibold text-slate-900"}`}>{m.name}</span>
                      <span className="block truncate text-xs text-slate-500">{m.subject || m.email || "Call-back request"}</span>
                    </span>
                    <span className="flex-none text-xs text-slate-400">{formatDate(m.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No messages yet. Contact form submissions will appear here.</p>
          )}
        </Card>

        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Lists</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {(Object.keys(COLLECTIONS) as CollectionName[]).map((n) => {
              const c = stats?.collections.find((x) => x.name === n);
              return (
                <li key={n}>
                  <Link href={`/admin/collections/${n}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className="text-sm font-medium text-slate-800">{COLLECTIONS[n].label}</span>
                    {!data ? (
                      <Skeleton className="h-4 w-16" />
                    ) : !c ? (
                      <Badge>{COLLECTIONS[n].defaults.length} built-in</Badge>
                    ) : c.usingDefaults ? (
                      <Badge tone="blue">{c.defaultCount} built-in</Badge>
                    ) : (
                      <span className="text-sm text-slate-500">
                        {c.active} shown{c.total > c.active ? ` · ${c.total - c.active} hidden` : ""}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Pages</h2>
        </div>
        <ul className="grid divide-y divide-slate-100 md:grid-cols-2 md:divide-y-0">
          {DOC_KEYS.map((k) => {
            const s = saved.get(k);
            return (
              <li key={k} className="md:border-b md:border-slate-100 md:odd:border-r">
                <Link href={`/admin/content/${k}`} className="flex items-start gap-3 px-5 py-4 hover:bg-slate-50">
                  <FileText size={18} className="mt-0.5 flex-none text-slate-400" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{DOCS[k].label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {s ? `Edited ${formatDate(s.updatedAt)}${s.updatedBy ? ` by ${s.updatedBy}` : ""}` : "Built-in content"}
                    </span>
                  </span>
                  <ArrowRight size={16} className="mt-0.5 flex-none text-slate-300" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

export function DbNotice({ db }: { db: Exclude<DbStatus, { state: "ready" }> }) {
  return (
    <Notice tone="warning" title={db.state === "not-configured" ? "Database not connected yet" : "Database problem"}>
      <p>{db.message}</p>
      <p className="mt-1">
        The website keeps working with its built-in content. To enable editing: create a MySQL database in Hostinger hPanel, import{" "}
        <code className="rounded bg-white/60 px-1">database/schema.sql</code> in phpMyAdmin and set the <code className="rounded bg-white/60 px-1">DB_*</code> environment
        variables (see README).
      </p>
    </Notice>
  );
}

function Stat({ icon, label, value, href, loading, accent }: { icon: React.ReactNode; label: string; value?: number; href: string; loading: boolean; accent?: boolean }) {
  return (
    <Link href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-pond-300 hover:shadow">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${accent ? "bg-pond-700 text-white" : "bg-pond-100 text-pond-700"}`}>{icon}</span>
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-2 font-display text-3xl font-semibold text-slate-900">{value ?? "—"}</p>}
    </Link>
  );
}

