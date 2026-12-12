"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

/** Error boundary screen for the dashboards (most often: database unreachable or not updated). */
export function DashboardError({ error, reset, loginHref }: { error: Error & { digest?: string }; reset: () => void; loginHref: string }) {
  return (
    <main id="main" className="flex min-h-screen items-center justify-center bg-[#F5F6FA] px-4 font-ui">
      <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-[0_24px_48px_-24px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/70">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle size={24} aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-slate-900">This page couldn&apos;t load</h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-slate-600">
          Usually this means the database can&apos;t be reached, or it needs the latest update. If you just deployed a new version, import{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[13px]">database/upgrade-2026-12-billing.sql</code> in phpMyAdmin (once), then try again.
        </p>
        {error.digest && <p className="mt-3 text-[12px] text-slate-400">Error reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-xl bg-dash-700 px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-dash-800">
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
          <a href={loginHref} className="inline-flex items-center rounded-xl px-4 py-2.5 text-[14px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
            Go to sign-in
          </a>
        </div>
      </div>
    </main>
  );
}
