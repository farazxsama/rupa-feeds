import dynamic from "next/dynamic";
import { DashboardSkeleton } from "@/components/admin/skeletons";
import { currentAdmin } from "@/lib/admin/currentUser";

const Dashboard = dynamic(() => import("@/components/admin/Dashboard"), { loading: () => <DashboardSkeleton /> });

export default async function DashboardPage() {
  const admin = await currentAdmin();
  return <Dashboard username={admin.username} />;
}
