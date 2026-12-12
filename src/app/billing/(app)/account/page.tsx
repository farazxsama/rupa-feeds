import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { ChangePassword } from "@/components/dashboard/ChangePassword";

export const metadata: Metadata = { title: "Change password" };

export default function BillingAccountPage() {
  return (
    <>
      <PageHeader eyebrow="Me" title="Change password" description="Forgot your password? Ask the super admin to set a new one for you." />
      <ChangePassword />
    </>
  );
}
