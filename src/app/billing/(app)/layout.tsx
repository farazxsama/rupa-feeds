import { BillingShell } from "@/components/billing/BillingShell";
import { currentUser } from "@/lib/admin/currentUser";

export const dynamic = "force-dynamic";

export default async function BillingAppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser("/billing/login");
  return <BillingShell user={{ name: user.name, role: user.role, branchName: user.branchName }}>{children}</BillingShell>;
}
