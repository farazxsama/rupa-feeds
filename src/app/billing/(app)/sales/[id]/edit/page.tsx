import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { FormSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit bill" };

const SaleForm = dynamic(() => import("@/components/billing/SaleForm"), { loading: () => <FormSkeleton rows={6} /> });

export default async function EditBillPage({ params }: { params: Promise<{ id: string }> }) {
  return <SaleForm editId={Number((await params).id)} />;
}
