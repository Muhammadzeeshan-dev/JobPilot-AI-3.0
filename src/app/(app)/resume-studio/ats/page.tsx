import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ResumeStudio } from "@/components/app/resume-studio";

export const metadata: Metadata = { title: "ATS Analyzer" };

export default function ResumeAtsPage() {
  return <div className="space-y-6"><PageHeader title="ATS Analyzer" description="Check a saved resume against a job’s listed skills. Scores are transparent heuristics, not employer ATS results." /><ResumeStudio mode="ats" /></div>;
}
