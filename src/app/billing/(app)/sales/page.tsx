import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { ListSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = { title: "Bills & sales" };

const SalesList = dynamic(() => import("@/components/billing/SalesList"), { loading: () => <ListSkeleton /> });

export default function SalesPage() {
  return <SalesList />;
}
