"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Award,
  Building2,
  FileText,
  FolderOpen,
  Home,
  Images,
  Inbox,
  Info,
  LayoutDashboard,
  LayoutGrid,
  MessageSquareQuote,
  Package,
  Phone,
  Settings,
  Receipt,
  ShoppingBag,
  UserCog,
  Video,
} from "lucide-react";
import { Shell, type ShellGroup } from "@/components/dashboard/Shell";
import { formatMoney } from "@/lib/billing/shared";
import { api } from "./api";

type Pulse = { unread: number; billingToday: number | null };

function buildNav(unread: number): ShellGroup[] {
  return [
    { links: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
    {
      title: "Pages",
      tone: "violet",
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
      tone: "sky",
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
      tone: "amber",
      links: [
        { href: "/admin/inquiries", label: "Messages", icon: Inbox, badge: unread },
        { href: "/admin/media", label: "Media library", icon: FolderOpen },
        { href: "/admin/content/settings", label: "Site settings & SEO", icon: Settings },
        { href: "/admin/content/billing", label: "Bill settings", icon: Receipt },
        { href: "/admin/account", label: "Users & account", icon: UserCog },
      ],
    },
  ];
}

/** Website content dashboard (super admins). */
export function AdminShell({ name, children }: { name: string; children: ReactNode }) {
  const pathname = usePathname();
  const [pulse, setPulse] = useState<Pulse>({ unread: 0, billingToday: null });

  // unread messages + today's billing, refreshed on navigation
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      api<{ stats: { inquiries: { unread: number } } | null }>("/api/admin/stats"),
      api<{ today: { amount: number } }>("/api/billing/stats"),
    ]).then(([a, b]) => {
      if (!alive) return;
      setPulse({
        unread: a.status === "fulfilled" ? a.value.stats?.inquiries.unread ?? 0 : 0,
        billingToday: b.status === "fulfilled" ? b.value.today.amount : null,
      });
    });
    return () => {
      alive = false;
    };
  }, [pathname]);

  return (
    <Shell
      area="Content studio"
      nav={buildNav(pulse.unread)}
      user={{ name, detail: "Super admin" }}
      switchTo={{ href: "/billing", label: "Open billing counter" }}
      topRight={
        pulse.billingToday !== null ? (
          <Link
            href="/billing/reports"
            title="Billing today, all branches"
            className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-white py-1.5 pl-3 pr-3.5 text-[12.5px] text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 md:flex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]" aria-hidden="true" />
            Billing today
            <span className="font-semibold tabular-nums text-zinc-900">{formatMoney(pulse.billingToday)}</span>
          </Link>
        ) : undefined
      }
    >
      {children}
    </Shell>
  );
}
