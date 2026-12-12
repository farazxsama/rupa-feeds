import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { DashboardSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = { title: "Reports" };

const Reports = dynamic(() => import("@/components/billing/Reports"), { loading: () => <DashboardSkeleton /> });

export default function ReportsPage() {
  return <Reports />;
}
