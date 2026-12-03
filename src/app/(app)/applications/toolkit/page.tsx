import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ApplicationToolkit } from "@/components/app/application-toolkit";

export const metadata: Metadata = { title: "Application Toolkit" };

export default function ApplicationToolkitPage() {
  return <div className="space-y-6"><PageHeader title="Application toolkit" description="Prepare a cover letter, recruiter message, introduction or follow-up—then review and send it yourself." /><ApplicationToolkit /></div>;
}
