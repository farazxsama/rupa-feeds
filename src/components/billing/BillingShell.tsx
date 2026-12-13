"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeftRight, BarChart3, Boxes, ExternalLink, KeyRound, LogOut, Menu, Plus, ScrollText, Store, Users, X, type LucideIcon } from "lucide-react";
import { api } from "@/components/admin/api";
import { ToastProvider } from "@/components/admin/Toast";
import { formatMoney, formatNumber, type BillingStats } from "@/lib/billing/shared";

type NavLink = { href: string; label: string; icon: LucideIcon; exact?: boolean };

const NAV: NavLink[] = [
  { href: "/billing/sales", label: "Bills & sales", icon: ScrollText },
  { href: "/billing/customers", label: "Customers", icon: Users },
  { href: "/billing/stock", label: "Stock", icon: Boxes },
  { href: "/billing/reports", label: "Reports", icon: BarChart3 },
];
const ME: NavLink[] = [{ href: "/billing/account", label: "Change password", icon: KeyRound }];

const TITLES: [string, string][] = [
  ["/billing/sales/", "Bill"],
  ["/billing/sales", "Bills & sales"],
  ["/billing/customers/", "Customer"],
  ["/billing/customers", "Customers"],
  ["/billing/stock", "Stock"],
  ["/billing/reports", "Reports"],
  ["/billing/account", "Change password"],
  ["/billing", "New bill"],
];

/**
 * Billing counter frame: clean light sidebar (neutral palette, no brand blue),
 * branch card, a big "New bill" action, today's figures in the top bar.
 * Wrapped in `.theme-billing` so the shared dashboard UI renders charcoal.
 */
export function BillingShell({ user, children }: { user: { name: string; role: "super_admin" | "staff"; branchName: string | null }; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [today, setToday] = useState<BillingStats["today"] | null>(null);
  const isSuper = user.role === "super_admin";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // today's figures (refreshed on navigation, e.g. after saving a bill)
  useEffect(() => {
    let alive = true;
    api<BillingStats>("/api/billing/stats")
      .then((s) => alive && setToday(s.today))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  const isActive = (l: NavLink) => (l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`));
  const title = TITLES.find(([p]) => (p.endsWith("/") ? pathname.startsWith(p) : pathname === p))?.[1] ?? "Billing";

  const signOut = async () => {
    setSigningOut(true);
    try {
      await api("/api/admin/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/billing/login");
    }
  };

  const initials =
    user.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?";

  const link = (l: NavLink) => {
    const active = isActive(l);
    return (
      <li key={l.href}>
        <Link
          href={l.href}
          aria-current={active ? "page" : undefined}
          className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
            active ? "bg-zinc-100 text-zinc-950" : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
          }`}
        >
          <l.icon size={17} strokeWidth={active ? 2.2 : 1.9} aria-hidden="true" className={active ? "text-zinc-950" : "text-zinc-400 group-hover:text-zinc-700"} />
          {l.label}
        </Link>
      </li>
    );
  };

  const newBillActive = pathname === "/billing";

  const sidebar = (
    <nav aria-label="Billing" className="flex h-full flex-col">
      <div className="flex h-16 flex-none items-center gap-2.5 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/rupa-logo.png" alt="" className="h-9 w-auto" />
        <div className="leading-tight">
          <p className="text-[14px] font-bold tracking-[0.08em] text-zinc-950">RUPA FEEDS</p>
          <p className="text-[11px] font-medium text-zinc-400">Billing counter</p>
        </div>
      </div>

      <div className="px-3">
        <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2.5">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-white text-zinc-600 shadow-sm ring-1 ring-zinc-200">
            <Store size={15} aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-zinc-400">{isSuper ? "Access" : "Branch"}</p>
            <p className="truncate text-[13px] font-semibold text-zinc-900">{isSuper ? "All branches" : user.branchName ?? "Not assigned"}</p>
          </div>
        </div>

        <Link
          href="/billing"
          aria-current={newBillActive ? "page" : undefined}
          className={`mt-3 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors ${
            newBillActive ? "bg-zinc-950 text-white ring-4 ring-zinc-950/10" : "bg-zinc-900 text-white hover:bg-zinc-950"
          }`}
        >
          <Plus size={16} strokeWidth={2.4} aria-hidden="true" /> New bill
        </Link>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5 [scrollbar-width:thin]">
        <div>
          <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Counter</p>
          <ul className="space-y-0.5">{NAV.map(link)}</ul>
        </div>
        <div>
          <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Account</p>
          <ul className="space-y-0.5">
            {ME.map(link)}
            {isSuper && (
              <li>
                <Link href="/admin" className="group flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900">
                  <ArrowLeftRight size={17} strokeWidth={1.9} aria-hidden="true" className="text-zinc-400 group-hover:text-zinc-700" />
                  Website admin
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="flex-none border-t border-zinc-200 p-3">
        <div className="flex items-center gap-3 rounded-xl p-1.5">
          <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-zinc-900 text-[12.5px] font-semibold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-semibold text-zinc-900">{user.name}</p>
            <p className="truncate text-[11.5px] text-zinc-500">{isSuper ? "Super admin" : "Counter staff"}</p>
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
      <div className="theme-billing min-h-screen bg-[#F7F7F8] text-zinc-900 print:bg-white">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-zinc-200 bg-white lg:block print:hidden">{sidebar}</aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden print:hidden">
            <button type="button" className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-[272px] max-w-[85vw] bg-white shadow-2xl">{sidebar}</aside>
          </div>
        )}

        <div className="lg:pl-[248px] print:pl-0">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8 print:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <button type="button" onClick={() => setOpen(true)} className="-ml-1 rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 lg:hidden" aria-label="Open menu">
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>
              <p className="truncate text-[14px] font-semibold text-zinc-900">{title}</p>
            </div>
            <div className="flex items-center gap-2">
              {today && (
                <Link
                  href="/billing/reports"
                  title="Today at a glance"
                  className="hidden items-center gap-3 rounded-full border border-zinc-200 bg-white py-1.5 pl-3 pr-3.5 text-[12.5px] text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 md:flex"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]" aria-hidden="true" />
                    Today
                  </span>
                  <span className="font-semibold tabular-nums text-zinc-900">{formatMoney(today.amount)}</span>
                  <span className="h-3.5 w-px bg-zinc-200" aria-hidden="true" />
                  <span className="tabular-nums">
                    {formatNumber(today.bills)} bill{today.bills === 1 ? "" : "s"}
                  </span>
                  {today.due > 0 && (
                    <>
                      <span className="h-3.5 w-px bg-zinc-200" aria-hidden="true" />
                      <span className="tabular-nums text-amber-700">{formatMoney(today.due)} due</span>
                    </>
                  )}
                </Link>
              )}
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <ExternalLink size={15} aria-hidden="true" /> <span className="hidden sm:inline">Website</span>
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
