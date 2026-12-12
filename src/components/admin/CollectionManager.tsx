"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, Eye, EyeOff, ImageOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { COLLECTIONS } from "@/content/registry";
import type { AdminItem, CollectionName } from "@/content/types";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Notice, PageHeader, Skeleton } from "./ui";
import type { EditTarget } from "./ItemEditor";

// The (large) form is only downloaded once an entry is opened.
const ItemEditor = dynamic(() => import("./ItemEditor"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40">
      <div className="rounded-xl bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-xl">Opening editor…</div>
    </div>
  ),
});

type Row = AdminItem<Record<string, unknown>>;
type ListResponse = { items: Row[]; defaults: Record<string, unknown>[] };

export default function CollectionManager({ name }: { name: CollectionName }) {
  const def = COLLECTIONS[name];
  const toast = useToast();
  const [list, setList] = useState<ListResponse | null>(null);
  const [error, setError] = useState<AdminApiError | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<EditTarget | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setList(await api<ListResponse>(`/api/admin/collections/${name}`));
    } catch (e) {
      setError(e instanceof AdminApiError ? e : new AdminApiError(0, "UNKNOWN", errorMessage(e)));
    }
  }, [name]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = list?.items ?? [];
  const usingDefaults = !!list && items.length === 0 && list.defaults.length > 0;
  const str = (r: Record<string, unknown>, k?: string) => (k ? String(r[k] ?? "") : "");

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((r) => JSON.stringify(r.data).toLowerCase().includes(s));
  }, [items, q]);

  const run = async (key: string, fn: () => Promise<unknown>, success?: string) => {
    setBusy(key);
    try {
      await fn();
      if (success) toast.success(success);
      await load();
    } catch (e) {
      toast.error("That didn't work", errorMessage(e));
      await load();
    } finally {
      setBusy(null);
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    const ids = items.map((r) => r.id);
    const j = index + dir;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    // optimistic
    setList((l) => (l ? { ...l, items: ids.map((id) => l.items.find((r) => r.id === id)!) } : l));
    void run(`move-${ids[j]}`, () => api(`/api/admin/collections/${name}/reorder`, { method: "POST", body: { ids } }));
  };

  const toggle = (r: Row) =>
    run(`toggle-${r.id}`, () => api(`/api/admin/collections/${name}/${r.id}`, { method: "PATCH", body: { isActive: !r.isActive } }), r.isActive ? "Hidden from the website" : "Visible on the website");

  const importDefaults = () =>
    run("import", async () => {
      const d = await api<{ imported: number }>(`/api/admin/collections/${name}/import`, { method: "POST" });
      toast.success(`Imported ${d.imported} ${def.label.toLowerCase()}`, "They can now be edited.");
    });

  const duplicate = (r: Row) => {
    const data = structuredClone(r.data);
    if (def.slugKey) data[def.slugKey] = `${str(r.data, def.slugKey)}-copy`;
    if (def.titleKey) data[def.titleKey] = `${str(r.data, def.titleKey)} (copy)`;
    setEditing({ id: null, data, isActive: false });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Lists"
        title={def.label}
        description={def.description}
        info="Drag order with the arrows; the website shows items in this order. Hidden items stay saved but are not shown on the website."
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setEditing({ id: null, data: null, isActive: true })} disabled={!!error}>
            Add {def.singular}
          </Button>
        }
      />

      {error && (
        <div className="mb-5">
          <Notice tone={error.status === 503 ? "warning" : "error"} title={`Couldn't load ${def.label.toLowerCase()}`} action={<Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>}>
            {error.message}
          </Notice>
        </div>
      )}

      {usingDefaults && (
        <div className="mb-5">
          <Notice
            tone="info"
            title={`The website is showing ${list!.defaults.length} built-in ${def.label.toLowerCase()}`}
            action={
              <Button size="sm" icon={<Download size={14} />} loading={busy === "import"} onClick={() => void importDefaults()}>
                Import them to edit
              </Button>
            }
          >
            Import them to edit, hide or reorder them. If you add a new {def.singular} instead, only the entries you add will be shown on the website.
          </Notice>
        </div>
      )}

      {!list && !error && (
        <Card className="divide-y divide-slate-100">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <Skeleton className="h-12 w-12" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </Card>
      )}

      {list && items.length > 5 && (
        <label className="relative mb-4 block max-w-sm">
          <span className="sr-only">Search {def.label}</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${def.label.toLowerCase()}`}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-dash-500 focus:outline-none focus:ring-2 focus:ring-dash-500/25"
          />
        </label>
      )}

      {list && items.length === 0 && !usingDefaults && (
        <EmptyState
          title={`No ${def.label.toLowerCase()} yet`}
          action={
            <Button icon={<Plus size={16} />} onClick={() => setEditing({ id: null, data: null, isActive: true })}>
              Add the first {def.singular}
            </Button>
          }
        >
          Entries you add appear on the website straight away.
        </EmptyState>
      )}

      {/* read-only preview of the built-in entries */}
      {usingDefaults && (
        <Card className="divide-y divide-slate-100 opacity-80">
          {list!.defaults.map((d, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <Thumb src={str(d, def.imageKey)} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">{str(d, def.titleKey) || "Untitled"}</p>
                <p className="truncate text-sm text-slate-500">{str(d, def.subtitleKey)}</p>
              </div>
              <Badge tone="sky">Built-in</Badge>
            </div>
          ))}
        </Card>
      )}

      {shown.length > 0 && (
        <Card className="divide-y divide-slate-100">
          {shown.map((r) => {
            const index = items.indexOf(r);
            const title = str(r.data, def.titleKey) || "Untitled";
            return (
              <div key={r.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${r.isActive ? "" : "bg-slate-50"}`}>
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  {def.imageKey && <Thumb src={str(r.data, def.imageKey)} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => setEditing({ id: r.id, data: r.data, isActive: r.isActive })} className="truncate text-left font-semibold text-slate-900 hover:text-dash-700">
                        {title}
                      </button>
                      {r.isActive ? <Badge tone="green">Live</Badge> : <Badge tone="amber">Hidden</Badge>}
                      {def.slugKey && <span className="truncate font-mono text-xs text-slate-400">/{name}/{str(r.data, def.slugKey)}</span>}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{str(r.data, def.subtitleKey)}</p>
                  </div>
                </div>
                <div className="flex flex-none items-center gap-0.5 self-end sm:self-auto">
                  <IconButton label="Move up" disabled={!!q || index === 0 || !!busy} onClick={() => move(index, -1)}>
                    <ArrowUp size={16} />
                  </IconButton>
                  <IconButton label="Move down" disabled={!!q || index === items.length - 1 || !!busy} onClick={() => move(index, 1)}>
                    <ArrowDown size={16} />
                  </IconButton>
                  <IconButton label={r.isActive ? "Hide from website" : "Show on website"} disabled={!!busy} onClick={() => void toggle(r)}>
                    {r.isActive ? <Eye size={16} /> : <EyeOff size={16} />}
                  </IconButton>
                  <IconButton label="Duplicate" onClick={() => duplicate(r)}>
                    <Copy size={16} />
                  </IconButton>
                  <IconButton label="Edit" onClick={() => setEditing({ id: r.id, data: r.data, isActive: r.isActive })}>
                    <Pencil size={16} />
                  </IconButton>
                  <IconButton label="Delete" danger onClick={() => setDeleting(r)}>
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </Card>
      )}
      {list && items.length > 0 && shown.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Nothing matches “{q}”.</p>}

      {editing && (
        <ItemEditor
          name={name}
          target={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={`Delete this ${def.singular}?`}
        body={
          <>
            <strong>{deleting ? str(deleting.data, def.titleKey) || "Untitled" : ""}</strong> will be removed from the website permanently. To keep it but stop showing it,
            use <em>Hide</em> instead.
          </>
        }
        busy={busy === "delete"}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          void run("delete", () => api(`/api/admin/collections/${name}/${deleting!.id}`, { method: "DELETE" }), `${def.singular.charAt(0).toUpperCase()}${def.singular.slice(1)} deleted`).then(() =>
            setDeleting(null)
          )
        }
      />
    </div>
  );
}

function Thumb({ src }: { src: string }) {
  const [bad, setBad] = useState(false);
  return (
    <span className="flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      {src && !bad ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="h-full w-full object-contain" onError={() => setBad(true)} />
      ) : (
        <ImageOff size={16} className="text-slate-300" aria-hidden="true" />
      )}
    </span>
  );
}

function IconButton({ label, children, onClick, disabled, danger }: { label: string; children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${danger ? "text-slate-500 hover:bg-red-50 hover:text-red-600" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}
    >
      {children}
    </button>
  );
}
