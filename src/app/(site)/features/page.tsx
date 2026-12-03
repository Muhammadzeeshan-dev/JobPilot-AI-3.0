import type { Metadata } from "next";
import Link from "next/link";
import {
  Bot,
  CalendarCheck,
  FileText,
  GraduationCap,
  Kanban,
  ShieldCheck,
  Sparkles,
  Target,
  Bell,
  ChartColumn,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Features" };

const groups = [
  {
    title: "Job Intelligence",
    blurb: "Explore and compare fictional sample roles",
    items: [
      { icon: Target, title: "Pakistan eligibility guidance", text: "Sample listings show a rules-based eligibility verdict and its illustrative evidence. Confirm current requirements directly with employers." },
      { icon: Sparkles, title: "Explainable comparisons", text: "Profile-fit rules show matched and missing skills; optional TF-IDF text similarity is a separate, unevaluated lexical signal, not a hiring probability." },
      { icon: ShieldCheck, title: "Clearly labelled sample listings", text: "The local catalog uses fictional companies and roles. No live job feed is connected." },
    ],
  },
  {
    title: "Resume Intelligence",
    blurb: "Draft and review your resume",
    items: [
      { icon: FileText, title: "Resume checklist", text: "A deterministic checklist reviews content and keyword coverage. It is not a learned model and does not predict a third-party ATS result." },
      { icon: FileText, title: "Profile-built resume", text: "Create and save profile-based resume drafts, then print or save the page as PDF. File upload and parsing are not implemented." },
      { icon: Target, title: "Job text comparison", text: "Explore lexical similarity and shared terms on recommendations. It has not been evaluated on real resume-job relevance labels." },
    ],
  },
  {
    title: "Application Management",
    blurb: "Nothing slips through",
    items: [
      { icon: Kanban, title: "Tracker with Kanban + table", text: "Seven statuses from Planned to Offer. Drag between stages, keep notes and status history per application." },
      { icon: CalendarCheck, title: "Interviews & reminders", text: "Schedule interviews, get reminders, keep prep notes attached to the application." },
      { icon: Bell, title: "Smart notifications", text: "Follow-up nudges, interview reminders, new matches and profile suggestions — in-app today, email when configured." },
    ],
  },
  {
    title: "Career Development",
    blurb: "Use deterministic career-preparation tools",
    items: [
      { icon: GraduationCap, title: "Skill gap & roadmap", text: "Compare exact profile skills with the current sample job catalog and track suggested learning tasks." },
      { icon: Bot, title: "Offline career guidance", text: "The local assistant uses canned guidance. No contextual AI provider is configured." },
      { icon: ChartColumn, title: "Application insights", text: "Track the stages of applications you enter in your account. The results reflect your own tracked demo data." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="accent" className="mb-4">Platform features</Badge>
        <h1 className="text-balance text-3xl font-bold tracking-tight text-navy dark:text-white sm:text-4xl">
          One platform, six connected systems
        </h1>
        <p className="mt-3 text-muted-foreground">
          Each feature feeds the next: your profile powers matching, matching powers applications, and everything
          powers your growth plan.
        </p>
      </div>

      <div className="mt-14 space-y-14">
        {groups.map((group, gi) => (
          <section key={group.title}>
            <div className="flex items-baseline gap-3">
              <span className="text-sm font-bold text-primary">0{gi + 1}</span>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-navy dark:text-white">{group.title}</h2>
                <p className="text-muted-foreground text-sm">{group.blurb}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item) => (
                <Card key={item.title} className="transition-shadow hover:shadow-md">
                  <CardContent>
                    <div className="bg-accent text-accent-foreground mb-4 flex size-10 items-center justify-center rounded-xl">
                      <item.icon className="size-5" />
                    </div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{item.text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-16 rounded-2xl bg-navy px-6 py-12 text-center text-white">
        <h2 className="text-2xl font-bold">Ready to try all of it?</h2>
        <p className="mx-auto mt-2 max-w-md text-slate-300">Free for job seekers. Your profile takes five minutes.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild size="lg" className="bg-blue-500 hover:bg-blue-400"><Link href="/register">Create free account</Link></Button>
          <Button asChild size="lg" variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"><Link href="/how-it-works">See how it works</Link></Button>
        </div>
      </div>
    </div>
  );
}
