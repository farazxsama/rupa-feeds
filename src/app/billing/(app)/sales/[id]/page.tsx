import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { FormSkeleton } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Bill" };

const BillView = dynamic(() => import("@/components/billing/BillView"), { loading: () => <FormSkeleton rows={4} /> });

export default async function BillPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  return <BillView id={Number(id)} autoPrint={sp.print === "1"} />;
}
