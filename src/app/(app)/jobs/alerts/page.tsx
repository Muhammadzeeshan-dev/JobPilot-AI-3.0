import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { JobAlerts } from "@/components/app/job-alerts";

export const metadata: Metadata = { title: "Job Alerts" };

export default function JobAlertsPage() {
  return <div className="space-y-6"><PageHeader title="Job alerts" description="Keep your job search focused with saved criteria and on-demand checks for newer listings." /><JobAlerts /></div>;
}
