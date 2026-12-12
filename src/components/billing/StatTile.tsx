import type { ReactNode } from "react";

/** Small figure tile used across billing screens. `value === null` shows a loading shimmer. */
export function StatTile({ label, value, sub, accent, warn, icon }: { label: string; value: ReactNode | null; sub?: ReactNode; accent?: boolean; warn?: boolean; icon?: ReactNode }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${
        accent
          ? "bg-[linear-gradient(160deg,#05058c_0%,#030360_100%)] text-white shadow-[0_12px_30px_-14px_rgba(5,5,140,0.6)]"
          : warn
            ? "bg-amber-50 ring-1 ring-amber-200"
            : "bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[11.5px] font-semibold uppercase tracking-[0.1em] ${accent ? "text-gold-300" : warn ? "text-amber-700" : "text-slate-500"}`}>{label}</p>
        {icon && <span className={accent ? "text-white/60" : "text-slate-400"}>{icon}</span>}
      </div>
      {value === null ? (
        <div aria-hidden="true" className={`mt-2 h-7 w-24 animate-pulse rounded-lg ${accent ? "bg-white/15" : "bg-slate-200/70"}`} />
      ) : (
        <p className={`mt-1.5 font-display text-[22px] font-bold leading-tight tabular-nums sm:text-[24px] ${accent ? "text-white" : warn ? "text-amber-900" : "text-slate-900"}`}>{value}</p>
      )}
      {sub && <p className={`mt-1 text-[12.5px] ${accent ? "text-white/60" : "text-slate-500"}`}>{sub}</p>}
    </div>
  );
}
