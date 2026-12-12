"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ImageOff, Search, Upload } from "lucide-react";
import { api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Button, Modal, Notice, Skeleton } from "./ui";
import { ACCEPT, uploadFile } from "./upload";
import type { MediaItem } from "@/lib/admin/types";

/** Modal for choosing (or uploading) a file from the media library. Lazy-loaded by AssetField. */
export default function MediaPicker({ kind, onPick, onClose }: { kind: "image" | "video"; onPick: (url: string) => void; onClose: () => void }) {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    api<MediaItem[]>(`/api/admin/media?kind=${kind}`)
      .then((d) => alive && setItems(d))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [kind]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items ?? []).filter((m) => !s || m.originalName.toLowerCase().includes(s) || m.alt.toLowerCase().includes(s));
  }, [items, q]);

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const item = await uploadFile(file);
      setItems((list) => [item, ...(list ?? [])]);
      setSelected(item.url);
      toast.success("Uploaded", file.name);
    } catch (e) {
      toast.error("Upload failed", errorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={kind === "image" ? "Choose an image" : "Choose a video"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!selected} onClick={() => selected && onPick(selected)}>
            Use selected
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by file name or description"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-dash-500 focus:outline-none focus:ring-2 focus:ring-dash-500/25"
          />
        </label>
        <Button variant="secondary" icon={<Upload size={16} />} loading={uploading} onClick={() => fileRef.current?.click()}>
          Upload new
        </Button>
        <input ref={fileRef} type="file" accept={ACCEPT[kind]} className="hidden" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
      </div>

      {error && <Notice tone="error" title="Couldn't load the media library">{error}</Notice>}
      {!error && items === null && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      )}
      {items && shown.length === 0 && (
        <p className="py-10 text-center text-sm text-slate-500">{items.length === 0 ? `No ${kind}s uploaded yet. Upload one above.` : "Nothing matches your search."}</p>
      )}
      {shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {shown.map((m) => {
            const active = selected === m.url;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setSelected(m.url)}
                  onDoubleClick={() => onPick(m.url)}
                  aria-pressed={active}
                  className={`group relative block w-full overflow-hidden rounded-xl border-2 text-left transition ${active ? "border-dash-700 ring-2 ring-dash-500/30" : "border-transparent hover:border-slate-300"}`}
                >
                  <span className="flex aspect-square items-center justify-center bg-slate-100">
                    {m.mimeType.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.url} alt={m.alt} loading="lazy" className="h-full w-full object-cover" />
                    ) : m.mimeType.startsWith("video/") ? (
                      <video src={m.url} muted preload="metadata" className="h-full w-full object-cover" />
                    ) : (
                      <ImageOff className="text-slate-400" />
                    )}
                  </span>
                  <span className="block truncate px-2 py-1.5 text-xs text-slate-600">{m.originalName}</span>
                  {active && (
                    <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-dash-700 text-white">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-slate-500">Tip: double-click a file to use it straight away. Files from /public (like /img/…) can also be typed into the field directly.</p>
    </Modal>
  );
}
