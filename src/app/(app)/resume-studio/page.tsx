import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ResumeStudio } from "@/components/app/resume-studio";

export const metadata: Metadata = { title: "Resume Studio" };

export default function ResumeStudioPage() {
  return <div className="space-y-6"><PageHeader title="Resume Studio" description="Create, save and print an editable resume draft built from your profile." /><ResumeStudio /></div>;
}
