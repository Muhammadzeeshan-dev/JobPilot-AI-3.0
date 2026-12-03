import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { CareerAssistant } from "@/components/app/career-assistant";

export const metadata: Metadata = { title: "Career Assistant" };

export default function CareerAssistantPage() {
  return <div className="space-y-6"><PageHeader title="Career assistant" description="Get honest, practical next steps for your career work." /><CareerAssistant /></div>;
}
