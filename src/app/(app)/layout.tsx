import { requireUser } from "@/lib/auth";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  return (
    <AppShell user={{ name: session.user.name, email: session.user.email, role: session.user.role }}>{children}</AppShell>
  );
}
