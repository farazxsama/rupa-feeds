"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { FolderOpen, ImageOff, Upload, X } from "lucide-react";
import { errorMessage } from "../api";
import { ACCEPT, uploadFile } from "../upload";
import { useToast } from "../Toast";
import { Button, inputCls } from "../ui";

// The library browser is only downloaded when someone opens it.
const MediaPicker = dynamic(() => import("../MediaPicker"), { ssr: false });

export function AssetField({
  id,
  kind,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  kind: "image" | "video";
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const [broken, setBroken] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const item = await uploadFile(file);
      onChange(item.url);
      setBroken(false);
      toast.success("Uploaded", file.name);
    } catch (e) {
      toast.error("Upload failed", errorMessage(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="flex h-24 w-full flex-none items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px] sm:w-36">
        {value && !broken ? (
          kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-contain" onError={() => setBroken(true)} onLoad={() => setBroken(false)} />
          ) : (
            <video src={value} muted playsInline preload="metadata" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          )
        ) : (
          <span className="flex flex-col items-center gap-1 px-2 text-center text-[11px] text-slate-400">
            <ImageOff size={18} aria-hidden="true" />
            {value ? "Can't load preview" : `No ${kind}`}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex gap-2">
          <input
            id={id}
            type="text"
            value={value}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            placeholder={kind === "image" ? "/img/photo.jpg or https://…" : "/video/clip.mp4"}
            onChange={(e) => {
              setBroken(false);
              onChange(e.target.value);
            }}
            className={inputCls(invalid)}
          />
          {value && (
            <button type="button" onClick={() => onChange("")} className="flex-none rounded-lg px-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Clear">
              <X size={16} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<Upload size={14} />} loading={busy} onClick={() => fileRef.current?.click()}>
            {busy ? "Uploading…" : `Upload ${kind}`}
          </Button>
          <Button size="sm" variant="ghost" icon={<FolderOpen size={14} />} onClick={() => setPicker(true)}>
            Choose from library
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT[kind]}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />
        </div>
      </div>
      {picker && (
        <MediaPicker
          kind={kind}
          onClose={() => setPicker(false)}
          onPick={(url) => {
            onChange(url);
            setBroken(false);
            setPicker(false);
          }}
        />
      )}
    </div>
  );
}
