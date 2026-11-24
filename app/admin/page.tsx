import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { currentAdmin } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return <AdminDashboard username={admin.username} />;
}
