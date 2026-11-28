import { prisma } from "@/lib/prisma";
import { AdminHeader } from "@/components/admin/AdminHeader";
import Link from "next/link";
import {
  Package,
  MapPin,
  MessageSquareQuote,
  Mail,
  ArrowUpRight,
  PlusCircle,
  Upload,
  Database,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  // Fetch overview statistics
  const [
    productsCount,
    branchesCount,
    testimonialsCount,
    inquiriesCount,
    unreadInquiriesCount,
    recentInquiries,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.branch.count(),
    prisma.testimonial.count(),
    prisma.contactInquiry.count(),
    prisma.contactInquiry.count({ where: { isRead: false } }),
    prisma.contactInquiry.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const stats = [
    {
      title: "Products",
      count: productsCount,
      desc: "Floating, Sinking & Polyculture",
      href: "/admin/products",
      icon: Package,
      color: "bg-amber-500",
      lightColor: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      title: "Branches",
      count: branchesCount,
      desc: "Pan-India physical locations",
      href: "/admin/branches",
      icon: MapPin,
      color: "bg-emerald-500",
      lightColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      title: "Customer Reviews",
      count: testimonialsCount,
      desc: "Farmer ratings & testimonials",
      href: "/admin/testimonials",
      icon: MessageSquareQuote,
      color: "bg-blue-600",
      lightColor: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      title: "Contact Inquiries",
      count: inquiriesCount,
      desc: `${unreadInquiriesCount} unread messages`,
      href: "/admin/inquiries",
      icon: Mail,
      color: "bg-indigo-600",
      lightColor: "bg-indigo-50 text-indigo-700 border-indigo-200",
      highlight: unreadInquiriesCount > 0,
    },
  ];

  return (
    <div className="flex-1 pb-12">
      <AdminHeader
        title="Dashboard Overview"
        description="Welcome to the Rupa Feeds management console."
      />

      <div className="max-w-7xl mx-auto px-8 pt-8 space-y-8">
        {/* PostgreSQL Database Status Card */}
        <div className="bg-gradient-to-r from-[#030378] to-[#0a094e] text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-blue-300">
              <Database size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-white">PostgreSQL Database Active</h3>
                <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-emerald-500/30">
                  <CheckCircle2 size={12} /> Connected
                </span>
              </div>
              <p className="text-xs text-blue-200/80 mt-1">
                Local Database: <code className="bg-white/10 px-1.5 py-0.5 rounded">localhost:5432 / rupafeeds</code>. Ready for production migration via <code className="bg-white/10 px-1.5 py-0.5 rounded">prisma/rupafeeds_dump.sql</code>.
              </p>
            </div>
          </div>
          <Link
            href="/admin/media"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition shadow-md whitespace-nowrap"
          >
            <Upload size={15} /> Upload Media
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.title}
                href={s.href}
                className="group bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-400 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`p-3 rounded-xl ${s.lightColor} border`}>
                      <Icon size={20} />
                    </span>
                    <span className="text-gray-400 group-hover:text-blue-600 transition">
                      <ArrowUpRight size={18} />
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-gray-500 mt-4">{s.title}</h4>
                  <p className="text-3xl font-bold text-gray-900 mt-1 tracking-tight">{s.count}</p>
                </div>
                <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span>{s.desc}</span>
                  {s.highlight && (
                    <span className="bg-red-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-full">
                      New
                    </span>
                  )}
                </p>
              </Link>
            );
          })}
        </div>

        {/* Quick Management Shortcuts */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h3 className="font-bold text-base text-gray-900 mb-4">Quick Management Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin/products"
              className="flex items-center gap-3 p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-blue-50/50 hover:border-blue-200 transition"
            >
              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <Package size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Manage Products</p>
                <p className="text-xs text-gray-500">Edit specs, packaging & copy</p>
              </div>
            </Link>

            <Link
              href="/admin/settings"
              className="flex items-center gap-3 p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-blue-50/50 hover:border-blue-200 transition"
            >
              <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <Database size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Homepage & Contact</p>
                <p className="text-xs text-gray-500">Hero, Why Rupa & CTA copy</p>
              </div>
            </Link>

            <Link
              href="/admin/branches"
              className="flex items-center gap-3 p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-blue-50/50 hover:border-blue-200 transition"
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <MapPin size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Branches & Locations</p>
                <p className="text-xs text-gray-500">Manage dealer contacts & maps</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Inquiries Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-gray-900">Recent Contact Inquiries</h3>
              <p className="text-xs text-gray-500 mt-0.5">Customer inquiries from the website contact form</p>
            </div>
            <Link
              href="/admin/inquiries"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition flex items-center gap-1"
            >
              View All Inquiries <ArrowUpRight size={14} />
            </Link>
          </div>

          {recentInquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              No inquiries received yet. Visitors can submit messages via the /contact page.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-6">Sender</th>
                    <th className="py-3 px-6">Subject</th>
                    <th className="py-3 px-6">Phone / Email</th>
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {recentInquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-gray-50/80 transition">
                      <td className="py-3.5 px-6 font-medium text-gray-900">
                        {inq.firstName} {inq.lastName}
                      </td>
                      <td className="py-3.5 px-6 text-gray-600">{inq.subject}</td>
                      <td className="py-3.5 px-6 text-xs text-gray-500">
                        <div>{inq.email}</div>
                        <div>{inq.phone}</div>
                      </td>
                      <td className="py-3.5 px-6 text-xs text-gray-500">
                        {new Date(inq.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-6">
                        {inq.isRead ? (
                          <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                            Read
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                            Unread
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
