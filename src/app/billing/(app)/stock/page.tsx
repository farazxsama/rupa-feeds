import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { FormSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Stock" };

const StockManager = dynamic(() => import("@/components/billing/StockManager"), { loading: () => <FormSkeleton rows={5} /> });

export default function StockPage() {
  return <StockManager />;
}
