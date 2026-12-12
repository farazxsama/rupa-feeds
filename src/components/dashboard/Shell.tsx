"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeftRight, ExternalLink, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { api } from "@/components/admin/api";
import { ToastProvider } from "@/components/admin/Toast";

export type ShellTone = "violet" | "sky" | "amber" | "emerald" | "zinc";
export type ShellLink = { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: number };
export type ShellGroup = { title?: string; tone?: ShellTone; links: ShellLink[] };

const TONE: Record<ShellTone, { icon: string; dot: string }> = {
  violet: { icon: "bg-violet-100 text-violet-700", dot: "bg-violet-500" },
  sky: { icon: "bg-sky-100 text-sky-700", dot: "bg-sky-500" },
  amber: { icon: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  emerald: { icon: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  zinc: { icon: "bg-zinc-900 text-white", dot: "bg-zinc-900" },
};

/**
 * Light dashboard frame (website admin): white sidebar with colour-coded
 * groups, glass top bar with the page title, user card and sign-out.
 */
export function Shell({
  area,
  nav,
  user,
  switchTo,
  topRight,
  children,
}: {
  /** Small label under the logo, e.g. "Content studio". */
  area: string;
  nav: ShellGroup[];
  user: { name: string; detail: string };
  /** Link to the other dashboard (super admins). */
  switchTo?: { href: string; label: string };
  /** Extra items in the top bar (left of "Website"). */
  topRight?: ReactNode;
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
  const current = nav.flatMap((g) => g.links).find(isActive);

  const signOut = async () => {
    setSigningOut(true);
    const loginPath = pathname.startsWith("/billing") ? "/billing/login" : "/admin/login";
    try {
      await api("/api/admin/auth/logout", { method: "POST" });
    } finally {
      window.location.assign(loginPath);
    }
  };

  const initials =
    user.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?";

  const sidebar = (
    <nav aria-label="Dashboard" className="flex h-full flex-col">
      <div className="flex h-16 flex-none items-center gap-2.5 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/rupa-logo.png" alt="" className="h-9 w-auto" />
        <div className="leading-tight">
          <p className="text-[14px] font-bold tracking-[0.08em] text-zinc-950">RUPA FEEDS</p>
          <p className="text-[11px] font-medium text-zinc-400">{area}</p>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-5 pt-2 [scrollbar-width:thin]">
        {nav.map((g, gi) => {
          const tone = TONE[g.tone ?? "zinc"];
          return (
            <div key={gi}>
              {g.title && (
                <p className="mb-1.5 flex items-center gap-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
                  {g.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {g.links.map((l) => {
                  const active = isActive(l);
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] font-medium transition-colors ${
                          active ? "bg-zinc-100 text-zinc-950" : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 flex-none items-center justify-center rounded-md transition-colors ${
                            active ? tone.icon : "text-zinc-400 group-hover:text-zinc-700"
                          }`}
                        >
                          <l.icon size={16} strokeWidth={active ? 2.2 : 1.9} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{l.label}</span>
                        {!!l.badge && (
                          <span className="rounded-full bg-rose-500 px-1.5 py-px text-[10.5px] font-bold tabular-nums text-white" aria-label={`${l.badge} new`}>
                            {l.badge > 99 ? "99+" : l.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="flex-none space-y-2 border-t border-zinc-200 p-3">
        {switchTo && (
          <Link
            href={switchTo.href}
            className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13px] font-semibold text-zinc-700 shadow-sm transition-colors hover:border-zinc-300 hover:text-zinc-950"
          >
            <ArrowLeftRight size={15} className="text-emerald-600" aria-hidden="true" /> {switchTo.label}
          </Link>
        )}
        <div className="flex items-center gap-3 rounded-xl p-1.5">
          <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-zinc-900 text-[12.5px] font-semibold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-semibold text-zinc-900">{user.name}</p>
            <p className="truncate text-[11.5px] text-zinc-500">{user.detail}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40"
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#F7F7F8] text-zinc-900 print:bg-white">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-zinc-200 bg-white lg:block print:hidden">{sidebar}</aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden print:hidden">
            <button type="button" className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-[280px] max-w-[85vw] bg-white shadow-2xl">{sidebar}</aside>
          </div>
        )}

        <div className="lg:pl-[256px] print:pl-0">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8 print:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <button type="button" onClick={() => setOpen(true)} className="-ml-1 rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 lg:hidden" aria-label="Open menu">
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>
              <p className="flex min-w-0 items-center gap-2 text-[13.5px] text-zinc-400">
                <span className="hidden sm:inline">{area}</span>
                {current && (
                  <>
                    <span className="hidden sm:inline" aria-hidden="true">
                      /
                    </span>
                    <span className="truncate font-semibold text-zinc-900">{current.label}</span>
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {topRight}
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <ExternalLink size={15} aria-hidden="true" /> <span className="hidden sm:inline">View website</span>
              </a>
            </div>
          </header>
          <main id="main" className="mx-auto max-w-site px-4 py-6 sm:px-6 sm:py-8 lg:px-10 print:p-0">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
