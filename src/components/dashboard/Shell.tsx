"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeftRight, ExternalLink, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { api } from "@/components/admin/api";
import { ToastProvider } from "@/components/admin/Toast";

export type ShellLink = { href: string; label: string; icon: LucideIcon; exact?: boolean };
export type ShellGroup = { title?: string; links: ShellLink[] };

/**
 * Shared frame for the admin (website content) and billing dashboards:
 * navy sidebar with gold accents, glass top bar, user card and sign-out.
 */
export function Shell({
  area,
  nav,
  user,
  switchTo,
  children,
}: {
  /** Small label under the logo, e.g. "Content studio" / "Billing counter". */
  area: string;
  nav: ShellGroup[];
  user: { name: string; detail: string };
  /** Link to the other dashboard (super admins). */
  switchTo?: { href: string; label: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (l: ShellLink) => (l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`));

  const signOut = async () => {
    setSigningOut(true);
    const loginPath = pathname.startsWith("/billing") ? "/billing/login" : "/admin/login";
    try {
      await api("/api/admin/auth/logout", { method: "POST" });
    } finally {
      window.location.assign(loginPath);
    }
  };

  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const sidebar = (
    <nav aria-label="Dashboard" className="flex h-full flex-col text-white">
      <div className="flex h-[72px] flex-none items-center gap-3 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/rupa-logo.png" alt="" className="h-10 w-auto drop-shadow" />
        <div className="leading-tight">
          <p className="font-display text-[15px] font-bold tracking-[0.14em]">RUPA FEEDS</p>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-300/90">{area}</p>
        </div>
      </div>
      <div className="mx-5 h-px bg-gradient-to-r from-white/0 via-white/15 to-white/0" />

      <div className="flex-1 space-y-7 overflow-y-auto px-3 py-6 [scrollbar-width:thin]">
        {nav.map((g, i) => (
          <div key={i}>
            {g.title && <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/35">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.links.map((l) => {
                const active = isActive(l);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all ${
                        active ? "bg-white/[0.11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      {active && <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gold-400" />}
                      <l.icon size={17} strokeWidth={1.9} aria-hidden="true" className={active ? "text-gold-300" : "text-white/45 group-hover:text-white/80"} />
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex-none space-y-2 p-3">
        {switchTo && (
          <Link
            href={switchTo.href}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeftRight size={16} className="text-gold-300" aria-hidden="true" /> {switchTo.label}
          </Link>
        )}
        <div className="flex items-center gap-3 rounded-2xl bg-black/20 p-2.5 ring-1 ring-white/10">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-500 text-[13px] font-bold text-pond-950"
          >
            {initials || "?"}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-semibold">{user.name}</p>
            <p className="truncate text-[11.5px] text-white/50">{user.detail}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-2 text-white/55 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );

  const sidebarBg = "bg-[radial-gradient(120%_60%_at_0%_0%,#1a19c4_0%,transparent_55%),linear-gradient(180deg,#05058c_0%,#030360_55%,#02023f_100%)]";

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#F5F6FA] text-slate-900 print:bg-white">
        <aside className={`fixed inset-y-0 left-0 z-30 hidden w-[264px] lg:block print:hidden ${sidebarBg}`}>{sidebar}</aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden print:hidden">
            <button type="button" className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setOpen(false)} />
            <aside className={`relative h-full w-[280px] max-w-[85vw] shadow-2xl ${sidebarBg}`}>{sidebar}</aside>
          </div>
        )}

        <div className="lg:pl-[264px] print:pl-0">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8 print:hidden">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>
              <span className="hidden items-center gap-2 text-[13px] font-medium text-slate-500 sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]" aria-hidden="true" />
                {area}
              </span>
            </div>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <ExternalLink size={15} aria-hidden="true" /> View website
            </a>
          </header>
          <main id="main" className="mx-auto max-w-site px-4 py-6 sm:px-6 sm:py-8 lg:px-10 print:p-0">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
