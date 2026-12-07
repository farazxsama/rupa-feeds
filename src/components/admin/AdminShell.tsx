"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Award,
  Building2,
  ExternalLink,
  FileText,
  Home,
  Images,
  Inbox,
  Info,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Phone,
  Settings,
  ShoppingBag,
  UserCog,
  Video,
  X,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";
import { api } from "./api";
import { ToastProvider } from "./Toast";

type NavLink = { href: string; label: string; icon: LucideIcon };
const NAV: { title?: string; links: NavLink[] }[] = [
  { links: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Pages",
    links: [
      { href: "/admin/content/home", label: "Home page", icon: Home },
      { href: "/admin/content/about", label: "About page", icon: Info },
      { href: "/admin/content/productsPage", label: "Products page", icon: ShoppingBag },
      { href: "/admin/content/branchesPage", label: "Branches page", icon: Building2 },
      { href: "/admin/content/galleryPage", label: "Gallery page", icon: LayoutGrid },
      { href: "/admin/content/contact", label: "Contact page", icon: Phone },
      { href: "/admin/content/sections", label: "Shared sections", icon: FileText },
    ],
  },
  {
    title: "Lists",
    links: [
      { href: "/admin/collections/products", label: "Products", icon: Package },
      { href: "/admin/collections/branches", label: "Branches", icon: Building2 },
      { href: "/admin/collections/testimonials", label: "Testimonials", icon: MessageSquareQuote },
      { href: "/admin/collections/certifications", label: "Certifications", icon: Award },
      { href: "/admin/collections/videos", label: "YouTube videos", icon: Video },
      { href: "/admin/collections/gallery", label: "Gallery photos", icon: Images },
    ],
  },
  {
    title: "Manage",
    links: [
      { href: "/admin/inquiries", label: "Messages", icon: Inbox },
      { href: "/admin/media", label: "Media library", icon: FolderOpen },
      { href: "/admin/content/settings", label: "Site settings", icon: Settings },
      { href: "/admin/account", label: "Account", icon: UserCog },
    ],
  },
];

export function AdminShell({ username, children }: { username: string; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const signOut = async () => {
    setSigningOut(true);
    try {
      await api("/api/admin/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/admin/login");
    }
  };

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="flex h-16 flex-none items-center gap-3 border-b border-white/10 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/rupa-logo.png" alt="" className="h-9 w-auto" />
        <span className="font-display text-sm font-semibold tracking-[0.12em] text-white">RUPA FEEDS</span>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV.map((g, i) => (
          <div key={i}>
            {g.title && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.links.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-white text-pond-900" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
                    >
                      <l.icon size={17} aria-hidden="true" className={active ? "text-pond-700" : "text-white/50"} />
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex-none border-t border-white/10 p-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">
          <ExternalLink size={17} className="text-white/50" aria-hidden="true" /> View website
        </a>
      </div>
    </nav>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
        {/* desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-pond-950 lg:block">{sidebar}</aside>

        {/* mobile drawer */}
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" className="absolute inset-0 bg-slate-900/50" aria-label="Close menu" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-72 max-w-[85vw] bg-pond-950 shadow-xl">{sidebar}</aside>
          </div>
        )}

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
            <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span className="hidden text-sm text-slate-500 lg:block">Content manager</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2 text-sm text-slate-700">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pond-100 text-sm font-semibold uppercase text-pond-700" aria-hidden="true">
                  {username.charAt(0)}
                </span>
                <span className="hidden font-medium sm:inline">{username}</span>
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          </header>
          <main id="main" className="mx-auto max-w-site px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
