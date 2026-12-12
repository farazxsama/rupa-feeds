"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, FileText, Image as ImageIcon, Inbox, Layers, Mail, ReceiptText } from "lucide-react";
import { formatMoney, formatNumber, type BillingStats } from "@/lib/billing/shared";
import { COLLECTIONS, DOCS, DOC_KEYS } from "@/content/registry";
import type { CollectionName } from "@/content/types";
import { api, errorMessage } from "./api";
import { Badge, Button, Card, InfoTip, Notice, PageHeader, Skeleton, formatDate } from "./ui";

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

  const unread = stats?.inquiries.unread ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Content studio"
        title={`${greeting}, ${username}`}
        description="Update the website's text, images, products and lists. Changes go live as soon as you save."
        info="Everything on the public website comes from here. Pages hold the text of each page; Lists hold repeating items such as products and branches."
        actions={
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[13.5px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)] ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
          >
            Open website <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        }
      />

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
        <Stat
          tone="rose"
          icon={<Inbox size={18} />}
          label="Unread messages"
          info="Contact form messages you haven't opened yet."
          value={stats?.inquiries.unread}
          sub={unread ? "Reply soon" : "All caught up"}
          href="/admin/inquiries"
          loading={!data}
        />
        <Stat tone="sky" icon={<Mail size={18} />} label="All messages" info="Every message received through the contact form." value={stats?.inquiries.total} sub="From the contact page" href="/admin/inquiries" loading={!data} />
        <Stat
          tone="violet"
          icon={<Layers size={18} />}
          label="Products"
          info="Products currently shown on the website. Hidden products are not counted."
          value={stats?.collections.find((c) => c.name === "products")?.active}
          sub="Shown on the website"
          href="/admin/collections/products"
          loading={!data}
        />
        <Stat tone="amber" icon={<ImageIcon size={18} />} label="Media files" info="Images and videos you uploaded. Use them in any page or list." value={stats?.media} sub="Images & videos" href="/admin/media" loading={!data} />
      </div>

      {/* billing */}
      {billing && (
        <Card className="mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <ReceiptText size={15} aria-hidden="true" />
              </span>
              Billing · all branches
              <InfoTip label="About billing">Live totals from every branch counter. Staff accounts bill only for their own branch.</InfoTip>
            </h2>
            <Link href="/billing/reports" className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 hover:text-slate-950">
              Reports <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <dl className="grid grid-cols-2 divide-slate-100 lg:grid-cols-4 lg:divide-x">
            {[
              { k: "Sales today", v: formatMoney(billing.today.amount), pill: <Badge tone="green">{formatNumber(billing.today.bills)} bills</Badge> },
              { k: "Bags today", v: formatNumber(billing.today.bags), pill: billing.today.due > 0 ? <Badge tone="amber">{formatMoney(billing.today.due)} on credit</Badge> : <Badge tone="teal">No credit</Badge> },
              { k: "This month", v: formatMoney(billing.month.amount), pill: <Badge tone="sky">{formatNumber(billing.month.bills)} bills</Badge> },
              { k: "Due this month", v: formatMoney(billing.month.due), pill: billing.month.due > 0 ? <Badge tone="orange">To collect</Badge> : <Badge tone="green">All collected</Badge> },
            ].map((x) => (
              <div key={x.k} className="px-5 py-4">
                <dt className="text-[12.5px] font-medium text-slate-500">{x.k}</dt>
                <dd className="mt-1 text-[22px] font-bold tabular-nums tracking-[-0.02em] text-slate-900">{x.v}</dd>
                <dd className="mt-1.5">{x.pill}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              Recent messages {unread > 0 && <Badge tone="rose">{unread} new</Badge>}
            </h2>
            <Link href="/admin/inquiries" className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 hover:text-slate-950">
              View all <ArrowRight size={14} aria-hidden="true" />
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
                  <Link href={`/admin/inquiries?open=${m.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                    <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-slate-100 text-[12.5px] font-semibold text-slate-600">
                      {m.name.charAt(0).toUpperCase() || "?"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`flex items-center gap-2 truncate text-[13.5px] ${m.isRead ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                        {m.name}
                        {!m.isRead && <Badge tone="rose">New</Badge>}
                      </span>
                      <span className="block truncate text-[12.5px] text-slate-500">{m.subject || m.email || "Call-back request"}</span>
                    </span>
                    <span className="flex-none text-[12px] text-slate-400">{formatDate(m.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-[13.5px] text-slate-500">No messages yet. Contact form submissions will appear here.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              Lists
              <InfoTip label="About lists">
                Repeating items shown on the website. &ldquo;Built-in&rdquo; means the list still uses the starter content; open it and import to start editing.
              </InfoTip>
            </h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {(Object.keys(COLLECTIONS) as CollectionName[]).map((n) => {
              const c = stats?.collections.find((x) => x.name === n);
              return (
                <li key={n}>
                  <Link href={`/admin/collections/${n}`} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                    <span className="text-[13.5px] font-medium text-slate-800">{COLLECTIONS[n].label}</span>
                    {!data ? (
                      <Skeleton className="h-4 w-16" />
                    ) : !c ? (
                      <Badge>{COLLECTIONS[n].defaults.length} built-in</Badge>
                    ) : c.usingDefaults ? (
                      <Badge tone="sky">{c.defaultCount} built-in</Badge>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Badge tone="green">{c.active} shown</Badge>
                        {c.total > c.active && <Badge>{c.total - c.active} hidden</Badge>}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
            Pages
            <InfoTip label="About pages">Each page has its own text, banner and SEO (title, description, keywords for Google).</InfoTip>
          </h2>
        </div>
        <ul className="grid gap-px bg-slate-100 sm:grid-cols-2 xl:grid-cols-4">
          {DOC_KEYS.map((k) => {
            const s = saved.get(k);
            return (
              <li key={k} className="bg-white">
                <Link href={`/admin/content/${k}`} className="group flex h-full flex-col gap-2 px-5 py-4 transition-colors hover:bg-slate-50">
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                      <FileText size={16} aria-hidden="true" />
                    </span>
                    {s ? <Badge tone="violet">Edited</Badge> : <Badge>Built-in</Badge>}
                  </span>
                  <span className="text-[14px] font-semibold text-slate-900">{DOCS[k].label}</span>
                  <span className="text-[12px] text-slate-500">{s ? `${formatDate(s.updatedAt)}${s.updatedBy ? ` · ${s.updatedBy}` : ""}` : "Starter content"}</span>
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

const STAT_TONE = {
  rose: "bg-rose-50 text-rose-600 ring-rose-100",
  sky: "bg-sky-50 text-sky-600 ring-sky-100",
  violet: "bg-violet-50 text-violet-600 ring-violet-100",
  amber: "bg-amber-50 text-amber-600 ring-amber-100",
};

function Stat({
  icon,
  label,
  value,
  sub,
  info,
  href,
  loading,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value?: number;
  sub: string;
  info: string;
  href: string;
  loading: boolean;
  tone: keyof typeof STAT_TONE;
}) {
  return (
    <div className="group relative rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 transition hover:ring-slate-300">
      <div className="flex items-center justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${STAT_TONE[tone]}`}>{icon}</span>
        <span className="relative z-10">
          <InfoTip label={`About ${label}`} align="right">
            {info}
          </InfoTip>
        </span>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[13px] font-medium text-slate-500">
        <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
          {label}
        </Link>
      </p>
      {loading ? <Skeleton className="mt-2 h-8 w-16" /> : <p className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.02em] text-slate-900">{value ?? "—"}</p>}
      <p className="mt-1 text-[12px] text-slate-400">{sub}</p>
    </div>
  );
}
