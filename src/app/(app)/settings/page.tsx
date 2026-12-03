import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { SettingsClient } from "@/components/app/settings-client";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireUser("/settings");
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Account, security, notifications, privacy and your data." />
      <SettingsClient />
    </div>
  );
}
