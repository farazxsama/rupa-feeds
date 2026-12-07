import { Suspense } from "react";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { ListSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = { title: "Messages" };

const InquiriesManager = dynamic(() => import("@/components/admin/InquiriesManager"), { loading: () => <ListSkeleton /> });

export default function InquiriesPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <InquiriesManager />
    </Suspense>
  );
}
