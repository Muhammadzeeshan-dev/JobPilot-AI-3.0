import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CalendarCheck,
  FileText,
  GraduationCap,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { JOB_CATEGORIES, PAK_ELIGIBILITY, workplaceLabel } from "@/lib/constants";
import { getFeaturedJobs } from "@/lib/jobs";
import { formatSalaryRange, timeAgo } from "@/lib/utils";
import { LogoMark } from "@/components/logo";
import { HeroShowcase } from "@/components/site/hero-showcase";

export const metadata: Metadata = {
  title: "JobPilot | Job Search & Career Tools for Pakistan",
  description:
    "Explore sample jobs, compare listed skills with your profile, build a resume, and organize applications with career tools designed for job seekers in Pakistan.",
  keywords: [
    "jobs in Pakistan",
    "graduate jobs Pakistan",
    "job search Pakistan",
    "career tools for students",
    "skill based job search",
  ],
};

const searchChallenges = [
  {
    n: "01",
    title: "The search spreads everywhere",
    text: "Job links, notes, and follow-ups can end up in different places.",
    response: "Keep roles and application progress together.",
    icon: Search,
  },
  {
    n: "02",
    title: "A title does not tell the whole story",
    text: "It takes time to compare a role’s listed skills with what you have learned.",
    response: "Review the requirements and skill overlap side by side.",
    icon: Target,
  },
  {
    n: "03",
    title: "The next step can feel unclear",
    text: "A missing skill or an application deadline can be easy to lose sight of.",
    response: "Use a checklist, roadmap, and tracker to plan your next action.",
    icon: CalendarCheck,
  },
];

const features = [
  { icon: Target, title: "Pakistan eligibility guidance", text: "Sample postings show a transparent eligibility verdict and its stated evidence. Confirm current requirements with the employer." },
  { icon: Sparkles, title: "Explainable job comparisons", text: "See profile-fit rules and exact skill overlap. Optional TF-IDF text similarity is shown separately and is not a hiring prediction." },
  { icon: FileText, title: "Resume builder & checklist", text: "Build a resume from your profile, review a heuristic checklist, and print or save it as PDF. No third-party ATS outcome is predicted." },
  { icon: Briefcase, title: "Application tracker", text: "Kanban and table views for every application — planned, applied, interview, offer — with follow-up reminders." },
  { icon: Bot, title: "Career preparation assistant", text: "Use guided offline advice for roadmaps, cover letters and interview practice. A contextual AI provider is not connected in this preview." },
  { icon: GraduationCap, title: "Skill gap & roadmap", text: "Compare exact skills in your profile with sample job requirements and track suggested learning tasks." },
];

const steps = [
  { n: 1, title: "Create your profile", text: "A 6-step guided onboarding: education, experience, skills, projects and preferences." },
  { n: 2, title: "Explore sample jobs", text: "Search and filter fictional sample roles. Compare profile fit, skill overlap and illustrative Pakistan eligibility." },
  { n: 3, title: "Apply & track", text: "Save jobs, log applications, set follow-ups, and move each one across your Kanban board." },
  { n: 4, title: "Grow & prepare", text: "Track skill gaps, review learning steps, and practice common interview questions." },
];

export default async function LandingPage() {
  const featured = await getFeaturedJobs(6);

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="hero-shell relative isolate overflow-hidden bg-navy text-white">
        <div className="hero-grid absolute inset-0" aria-hidden="true" />
        <div className="hero-glow-orb hero-glow-orb-one" aria-hidden="true" />
        <div className="hero-glow-orb hero-glow-orb-two" aria-hidden="true" />
        <div className="relative mx-auto grid min-h-[660px] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:min-h-[720px] lg:grid-cols-[0.95fr_1.05fr] lg:gap-4 lg:py-20">
          <div className="relative z-10 max-w-xl">
            <Badge className="mb-6 border border-white/10 bg-white/[0.07] px-3 py-1.5 text-blue-100 backdrop-blur">
              <span className="mr-1.5 size-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7]" />
              For students, graduates & job seekers in Pakistan
            </Badge>
            <h1 className="text-balance text-[2.8rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[4.4rem]">
              You have the skills.
              <span className="hero-heading-accent block">Find your next move.</span>
            </h1>
            <p className="mt-6 max-w-lg text-pretty text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
              A job search can become a pile of tabs and unanswered questions. Explore roles, compare listed skills with your profile, and keep your next steps in one place.
            </p>
            <form action="/jobs" className="hero-search mt-8 flex max-w-[560px] flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  name="q"
                  placeholder="Search a role, skill, or company"
                  className="h-[54px] w-full rounded-xl border border-white/10 bg-[#101d33] pl-11 pr-4 text-sm text-white placeholder:text-slate-400 outline-none transition focus:border-blue-300/60 focus:ring-2 focus:ring-blue-400/20"
                  aria-label="Search jobs by role, skill, or company"
                />
              </div>
              <Button type="submit" size="lg" className="h-[54px] rounded-xl bg-blue-500 px-6 text-white shadow-[0_12px_30px_rgb(37_99_235/0.3)] hover:bg-blue-400">
                Explore sample jobs <ArrowRight className="size-4" />
              </Button>
            </form>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-300 sm:text-sm">
              <span className="inline-flex items-center gap-2"><span className="hero-check">✓</span> Compare listed skills</span>
              <span className="inline-flex items-center gap-2"><span className="hero-check">✓</span> Shape your resume</span>
              <span className="inline-flex items-center gap-2"><span className="hero-check">✓</span> Track applications</span>
            </div>
            <p className="mt-7 text-xs leading-5 text-slate-400">
              Product preview with fictional sample listings; no live vacancies are connected.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-[680px]">
            <HeroShowcase />
          </div>
        </div>
        <div className="hero-bottom-fade absolute inset-x-0 bottom-0 h-24" aria-hidden="true" />
      </section>

      {/* ───────── Search story ───────── */}
      <section className="relative overflow-hidden bg-[#f5f8fd] py-20 dark:bg-slate-950 sm:py-24">
        <div className="pointer-events-none absolute -left-28 top-14 size-72 rounded-full bg-blue-200/30 blur-3xl dark:bg-blue-900/20" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">A more focused search</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-navy dark:text-white sm:text-4xl">
              Finding a first role is a journey, not a single search.
            </h2>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl leading-7">
              You finish a course, build skills, and start looking. Then the questions arrive: which roles fit, what should you work on, and how do you keep track? JobPilot brings those career steps into one workspace.
            </p>
          </div>

          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {searchChallenges.map((item) => (
              <Card key={item.n} className="group relative overflow-hidden border-slate-200/80 bg-white/90 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <CardContent className="relative p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tracking-widest text-blue-600 dark:text-blue-300">{item.n} / 03</span>
                    <span className="grid size-11 place-items-center rounded-2xl bg-blue-50 text-blue-700 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105 dark:bg-blue-950 dark:text-blue-300">
                      <item.icon className="size-5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-7 text-lg font-semibold tracking-tight text-navy dark:text-white">{item.title}</h3>
                  <p className="text-muted-foreground mt-2 min-h-12 text-sm leading-6">{item.text}</p>
                  <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                    <p className="text-sm font-medium leading-6 text-slate-700 dark:text-slate-200">{item.response}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mx-auto mt-9 flex max-w-3xl flex-col items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white/75 p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900/75 sm:flex-row sm:px-7 sm:text-left">
            <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">Start with what you know. Take the search one practical step at a time.</p>
            <Link href="/how-it-works" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-blue-700 hover:gap-3 dark:text-blue-300">
              See how it works <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── Categories ───────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Find your field</h2>
            <p className="text-muted-foreground mt-1 text-sm">Browse sample roles by discipline.</p>
          </div>
          <Link href="/jobs" className="hidden text-sm font-medium text-primary hover:underline sm:block">
            View all jobs →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {JOB_CATEGORIES.map((cat) => (
            <Link
              key={cat.value}
              href={`/jobs?category=${cat.value}`}
              className="group rounded-xl border bg-card p-4 text-center shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <p className="text-sm font-semibold group-hover:text-primary">{cat.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── Featured jobs ───────── */}
      <section className="bg-muted/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Explore sample roles</h2>
              <p className="text-muted-foreground mt-1 text-sm">Example listings from the local demo catalog.</p>
            </div>
            <Link href="/jobs" className="hidden text-sm font-medium text-primary hover:underline sm:block">
              Browse all →
            </Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map(({ job, company }) => (
              <Link key={job.id} href={`/jobs/${job.slug}`} className="group">
                <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-lg">
                  <CardContent className="flex h-full flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold group-hover:text-primary">{job.title}</p>
                        <p className="text-muted-foreground truncate text-sm">{company.name}</p>
                      </div>
                      <Badge variant={PAK_ELIGIBILITY[job.pakEligibility ?? "unknown"].tone as "success"}>
                        {PAK_ELIGIBILITY[job.pakEligibility ?? "unknown"].label}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      <span>{job.locationCity ?? "Remote"}</span>
                      <span>{workplaceLabel(job.workplace)}</span>
                      <span>{formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency ?? "PKR", job.salaryPeriod ?? "monthly")}</span>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-1">
                      <div className="flex flex-wrap gap-1">
                        {job.requiredSkills.slice(0, 3).map((s) => (
                          <Badge key={s} variant="muted" className="text-[11px]">{s}</Badge>
                        ))}
                      </div>
                      <span className="text-muted-foreground text-xs">{timeAgo(job.postedAt)}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Features ───────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white sm:text-3xl">
            The tools for each step, together
          </h2>
          <p className="text-muted-foreground mt-2">
            Build a profile, look closely at sample roles, prepare your application materials, and keep your progress visible.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} className="transition-shadow hover:shadow-md">
              <CardContent>
                <div className="bg-accent text-accent-foreground mb-4 flex size-11 items-center justify-center rounded-xl">
                  <f.icon className="size-5" />
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{f.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section className="bg-muted/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white sm:text-3xl">A clear path from search to follow-up</h2>
            <p className="text-muted-foreground mt-2">Start with your experience, then use the tools that fit your next step.</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n} className="relative">
                <div className="bg-card h-full rounded-xl border p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
                  <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">{s.n}</div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Honesty / eligibility ───────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Badge variant="accent" className="mb-4"><ShieldCheck className="size-3" /> Illustrative eligibility rules</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-navy dark:text-white sm:text-3xl">
              How the Pakistan eligibility check works
            </h2>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              Rules inspect location and work-authorisation wording in each job description, then show one of four
              verdicts with the matching text. Sample listings are fictional, so these results are illustrative:
            </p>
            <div className="mt-6 space-y-3">
              {Object.entries(PAK_ELIGIBILITY).map(([key, meta]) => (
                <div key={key} className="flex items-start gap-3 rounded-lg border bg-card p-3">
                  <Badge variant={meta.tone as "success"} className="mt-0.5 shrink-0">{meta.label}</Badge>
                  <p className="text-sm text-muted-foreground">{meta.description}</p>
                </div>
              ))}
            </div>
          </div>
          <Card className="overflow-hidden border-navy/10 bg-navy text-white dark:border-white/10">
            <CardContent className="gap-3">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <LogoMark className="size-6" /> Example job analysis · illustrative
              </div>
              <p className="mt-2 text-xl font-bold">Frontend Developer — Remote (Worldwide)</p>
              <div className="mt-4 space-y-2.5 text-sm">
                {[
                  ["Remote work", "Yes"],
                  ["Pakistan applicants", "Likely eligible"],
                  ["Visa sponsorship", "Not confirmed"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between rounded-lg bg-white/5 px-3.5 py-2.5">
                    <span className="text-slate-300">{k}</span>
                    <span className="font-semibold">{v}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 rounded-lg bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-200">
                Illustrative text-based assessment. Final eligibility must be confirmed with the employer — we never
                mark a job eligible just because it says &quot;remote&quot;.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ───────── CTA ───────── */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="premium-blue-panel relative overflow-hidden rounded-2xl px-6 py-14 text-center text-white">
          <div className="bg-grid absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="relative mx-auto max-w-xl">
            <CalendarCheck className="mx-auto mb-4 size-10 text-blue-300" />
            <h2 className="text-2xl font-bold sm:text-3xl">Make your next step a clear one.</h2>
            <p className="mt-3 text-slate-300">
              Start with your profile. Explore sample opportunities, decide what to work on next, and track the applications you choose to make.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-blue-500 hover:bg-blue-400">
                <Link href="/register">Create account</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                <Link href="/jobs">Explore sample jobs</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
