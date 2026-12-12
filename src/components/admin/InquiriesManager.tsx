"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Inbox, Mail, MailOpen, Phone, Search, Trash2 } from "lucide-react";
import type { Inquiry } from "@/lib/admin/types";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Modal, Notice, PageHeader, Skeleton, formatDate } from "./ui";

type Page = { items: Inquiry[]; total: number; page: number; pageSize: number };

export default function InquiriesManager() {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState<AdminApiError | null>(null);
  const [open, setOpen] = useState<Inquiry | null>(null);
  const [deleting, setDeleting] = useState<Inquiry | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const sp = new URLSearchParams({ page: String(page), pageSize: "20", filter, q: query });
      setData(await api<Page>(`/api/admin/inquiries?${sp}`));
    } catch (e) {
      setError(e instanceof AdminApiError ? e : new AdminApiError(0, "UNKNOWN", errorMessage(e)));
    }
  }, [page, filter, query]);

  useEffect(() => {
    void load();
  }, [load]);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setQuery(q.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const setRead = async (m: Inquiry, isRead: boolean, quiet = false) => {
    try {
      await api(`/api/admin/inquiries/${m.id}`, { method: "PATCH", body: { isRead } });
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === m.id ? { ...x, isRead } : x)) } : d));
      setOpen((o) => (o && o.id === m.id ? { ...o, isRead } : o));
      if (!quiet) toast.success(isRead ? "Marked as read" : "Marked as unread");
    } catch (e) {
      toast.error("Couldn't update the message", errorMessage(e));
    }
  };

  const view = (m: Inquiry) => {
    setOpen(m);
    if (!m.isRead) void setRead(m, true, true);
  };

  // open a specific message from the dashboard (?open=ID)
  const openId = Number(params.get("open"));
  useEffect(() => {
    if (!openId || !data) return;
    const m = data.items.find((x) => x.id === openId);
    if (m) view(m);
    router.replace("/admin/inquiries");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, data]);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/api/admin/inquiries/${deleting.id}`, { method: "DELETE" });
      toast.success("Message deleted");
      if (open?.id === deleting.id) setOpen(null);
      setDeleting(null);
      await load();
    } catch (e) {
      toast.error("Couldn't delete the message", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div>
      <PageHeader eyebrow="Manage" title="Messages" description="Everything sent through the contact form. Newest first." info="Only name and phone number are required on the contact form, so some messages are just call-back requests. Mark a message as read once you have replied." />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" className="inline-flex gap-1 rounded-xl bg-zinc-100 p-1">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              type="button"
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all ${filter === f ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(0,0,0,0.1)] ring-1 ring-zinc-200/70" : "text-zinc-500 hover:text-zinc-900"}`}
            >
              {f === "all" ? "All" : "Unread"}
            </button>
          ))}
        </div>
        <label className="relative w-full sm:max-w-xs">
          <span className="sr-only">Search messages</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, phone, text"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-dash-500 focus:outline-none focus:ring-2 focus:ring-dash-500/25"
          />
        </label>
      </div>

      {error && (
        <div className="mb-4">
          <Notice tone={error.status === 503 ? "warning" : "error"} title="Couldn't load messages" action={<Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>}>
            {error.message}
          </Notice>
        </div>
      )}

      {!data && !error && (
        <Card className="space-y-3 p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </Card>
      )}

      {data && data.items.length === 0 && (
        <EmptyState icon={<Inbox size={28} />} title={query || filter === "unread" ? "No matching messages" : "No messages yet"}>
          {query || filter === "unread" ? "Try a different search or filter." : "Messages sent through the contact form will appear here."}
        </EmptyState>
      )}

      {data && data.items.length > 0 && (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {data.items.map((m) => (
              <li key={m.id} className={`flex items-center gap-3 px-4 py-3 ${m.isRead ? "" : "bg-rose-50/40"}`}>
                <span className={`h-2 w-2 flex-none rounded-full ${m.isRead ? "" : "bg-rose-500"}`} aria-hidden="true" />
                <button type="button" onClick={() => view(m)} className="min-w-0 flex-1 text-left">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className={`truncate text-sm ${m.isRead ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                      {m.firstName} {m.lastName}
                    </span>
                    {m.subject && <Badge tone="violet">{m.subject}</Badge>}
                    {!m.isRead && <Badge tone="rose">New</Badge>}
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-slate-500">{m.message}</span>
                </button>
                <span className="hidden flex-none text-xs text-slate-400 sm:block">{formatDate(m.createdAt)}</span>
                <button
                  type="button"
                  onClick={() => void setRead(m, !m.isRead)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  title={m.isRead ? "Mark as unread" : "Mark as read"}
                  aria-label={m.isRead ? "Mark as unread" : "Mark as read"}
                >
                  {m.isRead ? <Mail size={16} /> : <MailOpen size={16} />}
                </button>
                <button type="button" onClick={() => setDeleting(m)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete message" title="Delete">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
            <span>
              {data.total} message{data.total === 1 ? "" : "s"}
            </span>
            <span className="flex items-center gap-2">
              <Button size="sm" variant="secondary" icon={<ChevronLeft size={14} />} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <span>
                Page {page} of {pages}
              </span>
              <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight size={14} />
              </Button>
            </span>
          </div>
        </Card>
      )}

      {open && (
        <Modal
          open
          onClose={() => setOpen(null)}
          title={`${open.firstName} ${open.lastName}`.trim()}
          size="lg"
          footer={
            <>
              <Button variant="ghost" icon={<Trash2 size={16} />} onClick={() => setDeleting(open)}>
                Delete
              </Button>
              <Button variant="secondary" onClick={() => void setRead(open, !open.isRead)}>
                Mark as {open.isRead ? "unread" : "read"}
              </Button>
              {open.email ? (
                <a href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject || "Your message to Rupa Feeds"}`)}`} className="inline-flex items-center gap-2 rounded-xl bg-dash-700 px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-dash-800">
                  <Mail size={16} /> Reply by email
                </a>
              ) : open.phone ? (
                <a href={`tel:${open.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 rounded-xl bg-dash-700 px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-dash-800">
                  <Phone size={16} /> Call back
                </a>
              ) : null}
            </>
          }
        >
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email</dt>
              <dd className="mt-0.5 break-all">
                {open.email ? (
                  <a href={`mailto:${open.email}`} className="font-medium text-dash-700 hover:underline">
                    {open.email}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</dt>
              <dd className="mt-0.5">
                {open.phone ? (
                  <a href={`tel:${open.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 font-medium text-dash-700 hover:underline">
                    <Phone size={13} /> {open.phone}
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Subject</dt>
              <dd className="mt-0.5">{open.subject || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Received</dt>
              <dd className="mt-0.5">{formatDate(open.createdAt)}</dd>
            </div>
          </dl>
          <div className="mt-5 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">{open.message}</div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this message?"
        body={`The message from ${deleting ? `${deleting.firstName} ${deleting.lastName}`.trim() : ""} will be deleted permanently.`}
        busy={busy}
        onClose={() => setDeleting(null)}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
