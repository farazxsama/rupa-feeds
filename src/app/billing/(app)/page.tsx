import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { FormSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "New bill" };

const SaleForm = dynamic(() => import("@/components/billing/SaleForm"), { loading: () => <FormSkeleton rows={6} /> });

export default async function NewBillPage({ searchParams }: { searchParams: Promise<{ customer?: string; repeat?: string }> }) {
  const sp = await searchParams;
  return <SaleForm customerId={Number(sp.customer) || undefined} repeatSaleId={Number(sp.repeat) || undefined} />;
}
