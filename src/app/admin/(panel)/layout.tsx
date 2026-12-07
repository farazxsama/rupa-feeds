import { AdminShell } from "@/components/admin/AdminShell";
import { currentAdmin } from "@/lib/admin/currentUser";

export const dynamic = "force-dynamic";

/** Signed-in admin area: sidebar, top bar and toasts. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  return <AdminShell username={admin.username}>{children}</AdminShell>;
}
