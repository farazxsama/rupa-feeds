"use client";

import { useRef, useState, type ReactNode } from "react";
import { Banknote, Camera, Clock3, CreditCard, Landmark, Loader2, Smartphone, UserRound, X } from "lucide-react";
import { api, errorMessage } from "@/components/admin/api";

/** Icon per payment mode (used in the counter buttons and the payment filter). */
export const PAYMENT_ICONS: Record<string, ReactNode> = {
  cash: <Banknote size={16} aria-hidden="true" />,
  upi: <Smartphone size={16} aria-hidden="true" />,
  card: <CreditCard size={16} aria-hidden="true" />,
  bank: <Landmark size={16} aria-hidden="true" />,
  credit: <Clock3 size={16} aria-hidden="true" />,
};

/** "Only with balance due" as a switch, sized like the other filter controls. */
export function DueToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[13.5px] font-medium transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-zinc-500/15 ${
        checked ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-zinc-600 hover:border-slate-300"
      }`}
    >
      <span className="whitespace-nowrap">Balance due only</span>
      <span aria-hidden="true" className={`relative h-5 w-9 flex-none rounded-full transition-colors ${checked ? "bg-amber-500" : "bg-zinc-200"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/** Optional customer photo: take / choose a picture, uploaded at once; shows a round preview. */
export function PhotoUpload({ value, onChange, error }: { value: string; onChange: (url: string) => void; error?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setErr(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await api<{ url: string }>("/api/billing/upload", { method: "POST", form });
      onChange(r.url);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-slate-700">
        Customer photo <span className="text-[11.5px] font-medium text-slate-400">Optional</span>
      </span>
      <div className="flex items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Customer" className="h-[46px] w-[46px] flex-none rounded-full object-cover ring-1 ring-slate-200" />
        ) : (
          <span className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-1 ring-slate-200">
            <UserRound size={20} aria-hidden="true" />
          </span>
        )}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
        >
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Camera size={15} aria-hidden="true" />}
          {busy ? "Uploading…" : value ? "Change" : "Add photo"}
        </button>
        {value && !busy && (
          <button type="button" onClick={() => onChange("")} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove photo">
            <X size={15} aria-hidden="true" />
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-label="Customer photo file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
      </div>
      {(err || error) && <span className="mt-1.5 block text-[12.5px] font-medium text-red-600">{err || error}</span>}
    </div>
  );
}
