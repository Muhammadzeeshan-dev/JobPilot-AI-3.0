import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Briefcase,
  Building,
  CalendarDays,
  CircleCheck,
  CircleExclamationPoint,
  CircleQuestionMark,
  CircleX,
  ExternalLink,
  GraduationCap,
  Info,
  MapPin,
  ShieldQuestionMark,
  Target,
} from "lucide-react";
import { getJobBySlug, recordJobView, getSimilarJobs } from "@/lib/jobs";
import { getSession } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SaveJobButton } from "@/components/app/save-job-button";
import { ReportDialog } from "@/components/app/report-dialog";
import { JobCard } from "@/components/app/job-card";
import { PAK_ELIGIBILITY, VISA_SPONSORSHIP, educationLabel, employmentLabel, workplaceLabel, EXPERIENCE_LEVELS } from "@/lib/constants";
import { MATCH_LEVEL_META } from "@/lib/matching";
import { cn, formatDate, formatSalaryRange, timeAgo } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getJobBySlug(slug);
  if (!data) return { title: "Job not found" };
  return {
    title: `${data.job.title} — ${data.company?.name ?? "Job"}`,
    description: `${data.job.title} at ${data.company?.name}. ${data.job.locationCity ?? "Remote"}, ${workplaceLabel(data.job.workplace)}.`,
  };
}

const STATUS_ICONS = {
  confirmed: CircleCheck,
  likely: BadgeCheck,
  unknown: CircleQuestionMark,
  not_eligible: CircleX,
} as const;

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  const data = await getJobBySlug(slug, session?.user.id);
  if (!data) notFound();

  const { job, company, eligibility, match, saved, source } = data;
  await recordJobView(job.id, session?.user.id);
  const similar = await getSimilarJobs(job, 3);

  const eligibilityMeta = PAK_ELIGIBILITY[job.pakEligibility ?? "unknown"];
  const StatusIcon = STATUS_ICONS[job.pakEligibility ?? "unknown"];
  const eligibilityTone =
    job.pakEligibility === "confirmed" ? "border-success/40 bg-success-soft/40" :
    job.pakEligibility === "not_eligible" ? "border-destructive/40 bg-destructive/5" :
    job.pakEligibility === "likely" ? "border-blue-300 bg-blue-50/60 dark:border-blue-800 dark:bg-blue-950/20" :
    "border-warning/40 bg-warning-soft/40";

  const applyHref = job.applyUrl ?? (job.applicationEmail ? `mailto:${job.applicationEmail}` : null);
  const applyInstructions =
    "This is a sample posting with a fictional company — the apply button demonstrates the flow and points to an example link.";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/jobs" className="text-muted-foreground inline-flex items-center gap-1.5 text-sm hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to jobs
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Main column */}
        <div className="space-y-6">
          {/* Header card */}
          <Card>
            <CardContent>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">{job.title}</h1>
                    {job.isFeatured && <Badge variant="navy">Featured</Badge>}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Building className="size-4" /> {company?.name}
                    {job.locationCity && <><span className="text-border">·</span><MapPin className="size-4" /> {job.locationCity}</>}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant="secondary">{workplaceLabel(job.workplace)}</Badge>
                    <Badge variant="secondary">{employmentLabel(job.employmentType ?? "full_time")}</Badge>
                    <Badge variant="secondary">{EXPERIENCE_LEVELS.find((l) => l.value === (job.experienceMinYears <= 1 ? "fresher" : job.experienceMinYears <= 3 ? "junior" : job.experienceMinYears <= 6 ? "mid" : "senior"))?.label ?? `${job.experienceMinYears}+ yrs`}</Badge>
                    <Badge variant="secondary">{educationLabel(job.educationLevel)}</Badge>
                    <Badge variant={eligibility.tone as "success"}>{eligibilityMeta.label} · Pakistan</Badge>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <p className={cn("font-semibold", (job.salaryMin || job.salaryMax) && "text-success")}>
                    {formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency ?? "PKR", job.salaryPeriod ?? "monthly")}
                  </p>
                  <div className="flex items-center gap-2">
                    {session && <SaveJobButton jobId={job.id} saved={saved} withLabel />}
                  </div>
                </div>
              </div>
              <Separator className="my-5" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <CalendarDays className="size-3.5" /> Posted {timeAgo(job.postedAt)}
                  {job.deadline && <> · Apply by <strong className="text-foreground">{formatDate(job.deadline)}</strong></>}
                </p>
                <ReportDialog jobId={job.id} loggedIn={Boolean(session)} />
              </div>
            </CardContent>
          </Card>

          {/* Match analysis (logged-in candidates) */}
          {session && match && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Target className="text-primary size-4" /> Your match analysis</CardTitle>
                <CardDescription>Why this job scored {match.score}% for you — no black box.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className={cn("flex size-16 items-center justify-center rounded-2xl text-xl font-bold", MATCH_LEVEL_META[match.level].className)}>
                    {match.score}%
                  </div>
                  <div className="flex-1">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                      <MatchRow label="Skills" value={`${match.skills.coverage}% of required`} good={match.skills.coverage >= 70} />
                      <MatchRow label="Experience" value={match.experience.status} good={match.experience.status === "match"} />
                      <MatchRow label="Education" value={match.education.status} good={match.education.status === "match"} />
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-success">Matched skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {match.skills.matched.length ? match.skills.matched.map((s) => <Badge key={s} variant="success" className="text-xs">{s}</Badge>) : <p className="text-muted-foreground text-sm">None listed</p>}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-warning">Missing skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {match.skills.missing.length ? match.skills.missing.map((s) => <Badge key={s} variant="warning" className="text-xs">{s}</Badge>) : <p className="text-muted-foreground text-sm">Nothing missing 🎉</p>}
                    </div>
                  </div>
                </div>
                {match.skills.missing.length > 0 && (
                  <Alert variant="info" className="mt-4">
                    <Info />
                    <AlertDescription>
                      Missing skills affect the rules-based fit. Add them to your profile when you have them, or start a learning roadmap.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {/* Description */}
          <Card>
            <CardHeader><CardTitle>About this role</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-3">
                {job.description.split("\n\n").map((p, i) => (
                  <p key={i} className="text-[15px] leading-relaxed text-foreground/90">{p}</p>
                ))}
              </div>
              {job.responsibilities.length > 0 && (
                <div>
                  <h3 className="mb-2 font-semibold">Responsibilities</h3>
                  <ul className="space-y-1.5">
                    {job.responsibilities.map((r) => (
                      <li key={r} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" /> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {job.educationField && (
                <p className="text-muted-foreground flex items-center gap-2 text-sm">
                  <GraduationCap className="size-4" /> Preferred field: {job.educationField}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader><CardTitle>Skills</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Required</p>
                <div className="flex flex-wrap gap-1.5">
                  {job.requiredSkills.map((s) => {
                    const matched = match?.skills.matched.includes(s);
                    return <Badge key={s} variant={matched ? "success" : "secondary"} className="text-xs">{s}{matched ? " ✓" : ""}</Badge>;
                  })}
                </div>
              </div>
              {job.preferredSkills.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preferred</p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.preferredSkills.map((s) => <Badge key={s} variant="muted" className="text-xs">{s}</Badge>)}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          {/* Apply card */}
          <Card>
            <CardContent className="space-y-3">
              {applyHref ? (
                <Button asChild size="lg" className="w-full">
                  <a href={applyHref} target="_blank" rel="noopener noreferrer nofollow">
                    Apply on company site <ExternalLink className="size-4" />
                  </a>
                </Button>
              ) : (
                <Button size="lg" className="w-full" disabled>No application link provided</Button>
              )}
              <p className="text-muted-foreground text-center text-xs">
                {applyHref
                  ? session
                    ? "You apply through the employer's official channel — JobPilot never auto-applies."
                    : <Link href={`/login?next=/jobs/${job.slug}`} className="text-primary underline">Log in to save jobs & see your match</Link>
                  : "Check the employer's official careers page for application instructions."}
              </p>
              <Alert variant="warning" showIcon={false} className="text-xs">
                <CircleExclamationPoint />
                <AlertDescription>{applyInstructions}</AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Pakistan eligibility engine */}
          <Card className={cn("border-2", eligibilityTone)}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">🇵🇰 Pakistan eligibility</CardTitle>
                <Badge variant={eligibilityMeta.tone as "success"} className="gap-1">
                  <StatusIcon className="size-3" /> {eligibilityMeta.label}
                </Badge>
              </div>
              <CardDescription>{eligibilityMeta.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="Remote work" value={job.workplace === "remote" ? "Yes" : job.workplace === "hybrid" ? "Hybrid" : "On-site"} />
              <Row label="Pakistan applicants" value={eligibilityMeta.label} />
              <Row label="Visa sponsorship" value={VISA_SPONSORSHIP[job.visaSponsorship ?? "unknown"]} />
              {eligibility.evidence.length > 0 && (
                <div>
                  <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <ShieldQuestionMark className="size-3.5" /> Evidence
                  </p>
                  <ul className="space-y-1.5">
                    {eligibility.evidence.map((e) => (
                      <li key={e} className="text-muted-foreground rounded-md bg-background/60 p-2 text-xs leading-relaxed">{e}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-muted-foreground border-t pt-3 text-[11px] leading-relaxed">
                Illustrative text-based assessment. Confirm current eligibility with the employer — a “remote” label alone is never proof.
              </p>
            </CardContent>
          </Card>

          {/* Source & meta */}
          <Card>
            <CardHeader><CardTitle>Listing details</CardTitle></CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <Row label="Company" value={company?.name ?? "—"} />
              <Row label="Category" value={job.category} />
              <Row label="Views" value={String(job.views + 1)} />
              <Row label="Source" value={source?.name ?? "Source not provided"} />
              <Row label="Last checked" value={job.lastCheckedAt ? formatDate(job.lastCheckedAt) : "—"} />
              {job.sourceUrl && (
                <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-primary inline-flex items-center gap-1 text-xs hover:underline">
                  View original posting <ExternalLink className="size-3" />
                </a>
              )}
              <p className="text-muted-foreground border-t pt-2.5 text-[11px]">
                Sample listing with a fictional company — clearly labelled to keep the platform honest.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Similar jobs */}
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold tracking-tight text-navy dark:text-white">Similar jobs</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {similar.map((r) => (
              <JobCard key={r.job.id} job={r.job} company={r.company} match={null} saved={false} showSave={false} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function MatchRow({ label, value, good }: { label: string; value: string; good: boolean }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={cn("font-medium capitalize", good ? "text-success" : "text-warning")}>{value}</p>
    </div>
  );
}
