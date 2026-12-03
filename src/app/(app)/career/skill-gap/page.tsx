import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { CareerRoadmap } from "@/components/app/career-roadmap";

export const metadata: Metadata = { title: "Skill Gap & Roadmap" };

export default function SkillGapPage() {
  return <div className="space-y-6"><PageHeader title="Skill gap & roadmap" description="Turn job requirements into a practical, trackable learning plan." /><CareerRoadmap /></div>;
}
