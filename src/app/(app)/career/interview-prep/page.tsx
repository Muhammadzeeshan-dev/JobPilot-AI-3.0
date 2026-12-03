import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { InterviewPrep } from "@/components/app/interview-prep";

export const metadata: Metadata = { title: "Interview Prep" };

export default function InterviewPrepPage() {
  return <div className="space-y-6"><PageHeader title="Interview practice" description="Prepare truthful examples and get clear structure feedback before your interview." /><InterviewPrep /></div>;
}
