"use client";

import type { ReactNode } from "react";
import { BarChart3, KeyRound, ReceiptText, ScrollText, Users } from "lucide-react";
import { Shell, type ShellGroup } from "@/components/dashboard/Shell";

const NAV: ShellGroup[] = [
  {
    links: [
      { href: "/billing", label: "New bill", icon: ReceiptText, exact: true },
      { href: "/billing/sales", label: "Bills & sales", icon: ScrollText },
      { href: "/billing/customers", label: "Customers", icon: Users },
      { href: "/billing/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  { title: "Me", links: [{ href: "/billing/account", label: "Change password", icon: KeyRound }] },
];

/** Billing counter dashboard (staff: their branch; super admin: every branch). */
export function BillingShell({ user, children }: { user: { name: string; role: "super_admin" | "staff"; branchName: string | null }; children: ReactNode }) {
  const detail = user.role === "super_admin" ? "Super admin · all branches" : user.branchName ?? "No branch assigned";
  return (
    <Shell area="Billing counter" nav={NAV} user={{ name: user.name, detail }} switchTo={user.role === "super_admin" ? { href: "/admin", label: "Website admin" } : undefined}>
      {children}
    </Shell>
  );
}
