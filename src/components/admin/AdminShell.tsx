"use client";

import type { ReactNode } from "react";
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
  ShoppingBag,
  UserCog,
  Video,
} from "lucide-react";
import { Shell, type ShellGroup } from "@/components/dashboard/Shell";

const NAV: ShellGroup[] = [
  { links: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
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
      { href: "/admin/content/settings", label: "Site settings & SEO", icon: Settings },
      { href: "/admin/account", label: "Users & account", icon: UserCog },
    ],
  },
];

/** Website content dashboard (super admins). */
export function AdminShell({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Shell area="Content studio" nav={NAV} user={{ name, detail: "Super admin" }} switchTo={{ href: "/billing", label: "Open billing counter" }}>
      {children}
    </Shell>
  );
}
