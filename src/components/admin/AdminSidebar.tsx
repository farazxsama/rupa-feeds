"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Sliders,
  FileText,
  MapPin,
  MessageSquareQuote,
  Mail,
  Images,
  ExternalLink,
  LogOut,
  Layers,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Site & Homepage", href: "/admin/settings", icon: Sliders },
  { label: "About Page", href: "/admin/about", icon: FileText },
  { label: "Branches", href: "/admin/branches", icon: MapPin },
  { label: "Testimonials", href: "/admin/testimonials", icon: MessageSquareQuote },
  { label: "Inquiries", href: "/admin/inquiries", icon: Mail },
  { label: "Media Library", href: "/admin/media", icon: Images },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    }
  };

  return (
    <aside className="w-64 flex-shrink-0 bg-[#04043b] text-white flex flex-col justify-between shadow-xl min-h-screen">
      <div>
        {/* Logo / Header */}
        <div className="p-6 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white shadow-lg">
            <Layers size={22} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-wide text-white">Rupa Feeds</h1>
            <span className="text-xs text-blue-300 font-medium uppercase tracking-wider">Admin Panel</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition duration-150 ${
                  isActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-900/50"
                    : "text-blue-100/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={18} className={isActive ? "text-white" : "text-blue-300"} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-white/10 space-y-2">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-blue-200 hover:bg-white/10 hover:text-white transition"
        >
          <span className="flex items-center gap-2">
            <ExternalLink size={15} /> View Live Website
          </span>
          <span className="text-[10px] bg-blue-500/30 px-2 py-0.5 rounded-full text-blue-200">Public</span>
        </Link>

        <button
          onClick={handleLogout}
          type="button"
          className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/20 hover:text-red-200 transition text-left"
        >
          <LogOut size={15} />
          Log Out
        </button>
      </div>
    </aside>
  );
}
