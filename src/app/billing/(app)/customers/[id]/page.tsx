import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { FormSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Customer" };

const CustomerProfile = dynamic(() => import("@/components/billing/CustomerProfile"), { loading: () => <FormSkeleton rows={4} /> });

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  return <CustomerProfile id={Number((await params).id)} />;
}
