import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Bookmark, Briefcase, FileText, GraduationCap, Search, Target, UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "How It Works" };

const steps = [
  {
    icon: UserRound,
    title: "1. Create your account",
    text: "Register with email and password. In development, verification and password-reset messages are available through the local demo mailbox.",
    details: ["Secure sessions with hashed tokens", "Password reset via one-time links", "Your data stays private by default"],
  },
  {
    icon: FileText,
    title: "2. Complete the 6-step profile",
    text: "Personal details, education, experience, skills, projects and preferences. Skill suggestions appear as you type; progress saves at every step.",
    details: ["Profile strength meter guides you", "Edit any section later from Profile", "Everything feeds your job matching"],
  },
  {
    icon: Search,
    title: "3. Explore sample jobs",
    text: "Search fictional sample listings by city, category, workplace, experience and salary. Recommendations show profile fit and optional TF-IDF text similarity separately.",
    details: ["Rules-based profile fit with skill overlap", "Illustrative Pakistan eligibility wording", "Save sample jobs to review later"],
  },
  {
    icon: Target,
    title: "4. Check eligibility before applying",
    text: "Open a sample listing to review its fictional description, stated skills, salary and illustrative eligibility verdict.",
    details: ["Four rules-based eligibility labels", "Sponsorship wording when present in the sample text", "Report inaccurate sample content"],
  },
  {
    icon: Briefcase,
    title: "5. Apply & track everything",
    text: "Log each application (from JobPilot or manually for external sites), track status from Planned to Offer, and keep notes and history per application.",
    details: ["Kanban board + table views", "Follow-up and interview reminders", "Status history timeline"],
  },
  {
    icon: GraduationCap,
    title: "6. Close skill gaps & prepare",
    text: "Compare exact skills in your profile with the sample catalogue, track suggested roadmap tasks and use interview-practice prompts.",
    details: ["Suggested learning tasks", "External resource links should be reviewed before use", "Save practice answers in your account"],
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <Badge variant="accent" className="mb-4">The complete journey</Badge>
        <h1 className="text-balance text-3xl font-bold tracking-tight text-navy dark:text-white sm:text-4xl">
          From profile to application tracking
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          This local demonstration connects profile, fictional job listings, tracking and career-preparation tools.
        </p>
      </div>

      <div className="mt-12 space-y-5">
        {steps.map((s, i) => (
          <Card key={s.title} className="relative overflow-visible">
            <CardContent className="flex gap-5">
              <div className="flex flex-col items-center">
                <div className="bg-accent text-accent-foreground flex size-12 shrink-0 items-center justify-center rounded-2xl">
                  <s.icon className="size-6" />
                </div>
                {i < steps.length - 1 && <div className="mt-2 w-px flex-1 bg-border" aria-hidden="true" />}
              </div>
              <div className="pb-2">
                <h2 className="text-lg font-semibold">{s.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                <ul className="mt-3 space-y-1.5">
                  {s.details.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <BadgeCheck className="text-success mt-0.5 size-4 shrink-0" /> {d}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border bg-card px-6 py-10 text-center">
        <Bookmark className="text-primary size-8" />
        <h2 className="text-xl font-bold">Ready to start step 1?</h2>
        <p className="text-muted-foreground max-w-md text-sm">It takes under a minute, and your progress saves automatically.</p>
        <Button asChild size="lg" className="mt-2"><Link href="/register">Create your free account</Link></Button>
      </div>
    </div>
  );
}
