import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default function HomePage({
  searchParams,
}: {
  searchParams: { alasan?: string };
}) {
  return <LoginForm alasan={searchParams.alasan} />;
}
