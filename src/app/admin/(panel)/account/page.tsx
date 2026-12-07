import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { FormSkeleton } from "@/components/admin/ui";
import { currentAdmin } from "@/lib/admin/currentUser";

export const metadata: Metadata = { title: "Account" };

const AccountSettings = dynamic(() => import("@/components/admin/AccountSettings"), { loading: () => <FormSkeleton rows={4} /> });

export default async function AccountPage() {
  const admin = await currentAdmin();
  return <AccountSettings currentId={admin.id} />;
}
