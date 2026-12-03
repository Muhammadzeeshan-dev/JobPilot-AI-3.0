import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Compass, FileText, GraduationCap, MessagesSquare, Rocket } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Career Resources",
  description: "Free career guides for Pakistani students and fresh graduates: CVs, interviews, roadmaps and job-search strategy.",
};

const guides = [
  {
    icon: FileText,
    title: "The ATS-friendly CV, explained",
    tag: "Resumes",
    minutes: 7,
    summary: "What applicant tracking systems actually parse, why tables and graphics break them, and the simple structure that survives every parser.",
    points: ["Single-column layout wins", "Standard section headings (Experience, Education, Skills)", "Mirror keywords from the job posting naturally"],
  },
  {
    icon: MessagesSquare,
    title: "Interview answers that aren't memorised",
    tag: "Interviews",
    minutes: 6,
    summary: "A framework for behavioural questions (STAR-L) that sounds like you, plus the three questions every Pakistani fresh graduate should prepare.",
    points: ["Situation, Task, Action, Result — plus what you Learned", "Prepare 4 stories, reuse them everywhere", "End with your own questions"],
  },
  {
    icon: Rocket,
    title: "Fresh graduate to hired in 90 days",
    tag: "Strategy",
    minutes: 9,
    summary: "A realistic week-by-week plan: profile setup, 15 tailored applications, follow-ups, skill sprints and offer evaluation.",
    points: ["Quality over volume: 5 tailored > 50 generic", "Follow up after 5–7 days, once", "Track everything — data beats feelings"],
  },
  {
    icon: Compass,
    title: "Remote jobs & Pakistan eligibility",
    tag: "Remote work",
    minutes: 5,
    summary: "How to read a remote posting like a recruiter: work-authorisation language, region restrictions, contractor setups, and red flags.",
    points: ["\"Remote (US only)\" means what it says", "B2B contracts ≠ employment", "Always confirm time-zone expectations"],
  },
  {
    icon: GraduationCap,
    title: "Skill roadmaps that actually finish",
    tag: "Learning",
    minutes: 8,
    summary: "Why most learning plans die in week two, and how milestone-based roadmaps with weekly targets keep you moving.",
    points: ["Pick one target role, not five", "Build projects, not just tutorials", "Ship something small every week"],
  },
  {
    icon: BookOpen,
    title: "Salary talk for first-time job seekers",
    tag: "Offers",
    minutes: 6,
    summary: "Researching ranges, answering the expectations question, and evaluating an offer beyond the number.",
    points: ["Use disclosed ranges in postings", "\"Flexible — what's budgeted for this role?\"", "Compare total value, not just salary"],
  },
];

export default function CareerResourcesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="accent" className="mb-4">Free guides</Badge>
        <h1 className="text-balance text-3xl font-bold tracking-tight text-navy dark:text-white sm:text-4xl">
          Career resources for Pakistan&apos;s job seekers
        </h1>
        <p className="mt-3 text-muted-foreground">
          Short, practical guides written for the local market — no generic recycled advice.
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {guides.map((g) => (
          <Card key={g.title} className="transition-shadow hover:shadow-md">
            <CardContent className="flex h-full flex-col">
              <div className="bg-accent text-accent-foreground mb-4 flex size-10 items-center justify-center rounded-xl">
                <g.icon className="size-5" />
              </div>
              <Badge variant="muted" className="w-fit">{g.tag}</Badge>
              <h2 className="mt-2 font-semibold leading-snug">{g.title}</h2>
              <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{g.summary}</p>
              <ul className="mt-3 space-y-1">
                {g.points.map((p) => (
                  <li key={p} className="text-muted-foreground flex items-start gap-2 text-[13px]">
                    <span className="text-primary mt-1.5 size-1 shrink-0 rounded-full bg-current" />{p}
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground mt-auto pt-4 text-xs">{g.minutes} min read · Full article coming with the blog (Phase 4)</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border bg-card px-6 py-10 text-center">
        <h2 className="text-xl font-bold">Want personalised guidance instead?</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm">
          Your dashboard turns these principles into your own roadmap, based on your actual skill gaps.
        </p>
        <Button asChild className="mt-5"><Link href="/register">Build my roadmap</Link></Button>
      </div>
    </div>
  );
}
