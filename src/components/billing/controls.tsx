"use client";

import type { ReactNode } from "react";
import { Banknote, Clock3, CreditCard, Landmark, Smartphone } from "lucide-react";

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
