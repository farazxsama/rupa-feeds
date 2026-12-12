import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { ListSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = { title: "Customers" };

const CustomersList = dynamic(() => import("@/components/billing/CustomersList"), { loading: () => <ListSkeleton /> });

export default function CustomersPage() {
  return <CustomersList />;
}
