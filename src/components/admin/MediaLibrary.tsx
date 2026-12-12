"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Film, ImageOff, Trash2, UploadCloud } from "lucide-react";
import type { MediaItem } from "@/lib/admin/types";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { ACCEPT, uploadFile } from "./upload";
import { Button, Card, ConfirmDialog, EmptyState, Notice, PageHeader, Skeleton, formatDate, inputCls } from "./ui";

const size = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function MediaLibrary() {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<AdminApiError | null>(null);
  const [kind, setKind] = useState<"all" | "image" | "video">("all");
  const [uploads, setUploads] = useState<{ name: string; state: "uploading" | "done" | "error"; message?: string }[]>([]);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");
  const [savingAlt, setSavingAlt] = useState(false);
  const [deleting, setDeleting] = useState<MediaItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await api<MediaItem[]>("/api/admin/media"));
    } catch (e) {
      setError(e instanceof AdminApiError ? e : new AdminApiError(0, "UNKNOWN", errorMessage(e)));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const shown = useMemo(() => (items ?? []).filter((m) => kind === "all" || m.mimeType.startsWith(`${kind}/`)), [items, kind]);

  const uploadMany = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    setUploads(list.map((f) => ({ name: f.name, state: "uploading" })));
    let ok = 0;
    for (let i = 0; i < list.length; i++) {
      try {
        const item = await uploadFile(list[i]);
        setItems((xs) => [item, ...(xs ?? [])]);
        setUploads((u) => u.map((x, j) => (j === i ? { ...x, state: "done" } : x)));
        ok++;
      } catch (e) {
        setUploads((u) => u.map((x, j) => (j === i ? { ...x, state: "error", message: errorMessage(e) } : x)));
      }
    }
    if (ok) toast.success(`Uploaded ${ok} file${ok === 1 ? "" : "s"}`);
    if (ok < list.length) toast.error(`${list.length - ok} file${list.length - ok === 1 ? "" : "s"} failed`, "See the details above the library.");
    else setTimeout(() => setUploads([]), 2500);
    if (fileRef.current) fileRef.current.value = "";
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Path copied", url);
    } catch {
      toast.info("Copy this path", url);
    }
  };

  const saveAlt = async () => {
    if (!selected) return;
    setSavingAlt(true);
    try {
      await api(`/api/admin/media/${selected.id}`, { method: "PATCH", body: { alt } });
      setItems((xs) => xs?.map((x) => (x.id === selected.id ? { ...x, alt } : x)) ?? null);
      setSelected({ ...selected, alt });
      toast.success("Description saved");
    } catch (e) {
      toast.error("Couldn't save the description", errorMessage(e));
    } finally {
      setSavingAlt(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/api/admin/media/${deleting.id}`, { method: "DELETE" });
      setItems((xs) => xs?.filter((x) => x.id !== deleting.id) ?? null);
      if (selected?.id === deleting.id) setSelected(null);
      toast.success("File deleted");
      setDeleting(null);
    } catch (e) {
      toast.error("Couldn't delete the file", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Manage"
        title="Media library"
        description="Upload photos and videos, then pick them in any image field."
        info="Allowed: JPG, PNG, WebP, GIF, AVIF, MP4 and WebM, up to 8 MB each. SVG files are not accepted for safety. Use wide images (about 1920 px) for page banners."
        actions={
          <Button icon={<UploadCloud size={16} />} onClick={() => fileRef.current?.click()} disabled={!!error}>
            Upload files
          </Button>
        }
      />
      <input ref={fileRef} type="file" multiple accept={ACCEPT.all} className="hidden" onChange={(e) => e.target.files && void uploadMany(e.target.files)} />

      {error && (
        <div className="mb-4">
          <Notice tone={error.status === 503 ? "warning" : "error"} title="Couldn't load the media library" action={<Button size="sm" variant="secondary" onClick={() => void load()}>Retry</Button>}>
            {error.message}
          </Notice>
        </div>
      )}

      {!error && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void uploadMany(e.dataTransfer.files);
          }}
          className={`mb-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${drag ? "border-dash-500 bg-dash-100/40" : "border-slate-300 bg-white"}`}
        >
          <UploadCloud size={26} className="text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-sm text-slate-600">
            Drag files here or{" "}
            <button type="button" onClick={() => fileRef.current?.click()} className="font-semibold text-dash-700 hover:underline">
              browse
            </button>
          </p>
        </div>
      )}

      {uploads.length > 0 && (
        <Card className="mb-5 divide-y divide-slate-100">
          {uploads.map((u, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className="truncate text-slate-700">{u.name}</span>
              <span className={u.state === "error" ? "text-right text-red-600" : u.state === "done" ? "text-emerald-600" : "text-slate-500"}>
                {u.state === "uploading" ? "Uploading…" : u.state === "done" ? "Done" : u.message}
              </span>
            </div>
          ))}
        </Card>
      )}

      <div className="mb-4 inline-flex gap-1 rounded-xl bg-zinc-100 p-1">
        {(["all", "image", "video"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all ${kind === k ? "bg-white text-zinc-950 shadow-[0_1px_3px_rgba(0,0,0,0.1)] ring-1 ring-zinc-200/70" : "text-zinc-500 hover:text-zinc-900"}`}
          >
            {k === "all" ? "All" : k === "image" ? "Images" : "Videos"}
          </button>
        ))}
      </div>

      {!items && !error && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      )}
      {items && shown.length === 0 && (
        <EmptyState title="Nothing here yet">Uploaded files appear here. Images that ship with the site (in /public/img) can still be used by typing their path, e.g. /img/hero-intro.jpg.</EmptyState>
      )}
      {shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => {
                  setSelected(m);
                  setAlt(m.alt);
                }}
                className={`block w-full overflow-hidden rounded-xl border bg-white text-left shadow-sm transition hover:border-dash-300 ${selected?.id === m.id ? "border-dash-700 ring-2 ring-dash-500/30" : "border-slate-200"}`}
              >
                <span className="flex aspect-square items-center justify-center bg-slate-100">
                  {m.mimeType.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.url} alt={m.alt} loading="lazy" className="h-full w-full object-cover" />
                  ) : m.mimeType.startsWith("video/") ? (
                    <Film className="text-slate-400" aria-hidden="true" />
                  ) : (
                    <ImageOff className="text-slate-400" aria-hidden="true" />
                  )}
                </span>
                <span className="block truncate px-3 pt-2 text-xs font-medium text-slate-700">{m.originalName}</span>
                <span className="block px-3 pb-2 text-[11px] text-slate-400">{size(m.sizeBytes)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <Card className="sticky bottom-4 mt-6 p-4 shadow-lg">
          <div className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{selected.originalName}</p>
              <p className="text-xs text-slate-500">
                {selected.mimeType} · {size(selected.sizeBytes)} · uploaded {formatDate(selected.createdAt)}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="truncate rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">{selected.url}</code>
                <Button size="sm" variant="ghost" icon={<Copy size={14} />} onClick={() => void copy(selected.url)}>
                  Copy path
                </Button>
              </div>
            </div>
            <div className="flex flex-1 items-end gap-2">
              <label className="flex-1">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Description (alt text)</span>
                <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={255} className={inputCls()} placeholder="What does the image show?" />
              </label>
              <Button variant="secondary" icon={<Check size={16} />} loading={savingAlt} disabled={alt === selected.alt} onClick={() => void saveAlt()}>
                Save
              </Button>
              <Button variant="ghost" icon={<Trash2 size={16} />} onClick={() => setDeleting(selected)} className="hover:!bg-red-50 hover:!text-red-600">
                Delete
              </Button>
            </div>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this file?"
        body={
          <>
            <strong>{deleting?.originalName}</strong> will be deleted. Any page still using <code>{deleting?.url}</code> will show a broken image until you pick another one.
          </>
        }
        busy={busy}
        onClose={() => setDeleting(null)}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
