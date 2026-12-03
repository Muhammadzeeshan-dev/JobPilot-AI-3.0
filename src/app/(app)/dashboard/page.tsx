import { desc, eq, and, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { APPLICATION_STATUSES, PAK_ELIGIBILITY, applicationStatusLabel, workplaceLabel } from "@/lib/constants";
import { getProfileCompletion, topMissingSkills } from "@/lib/profile";
import { getRecommendedJobs } from "@/lib/jobs";
import { formatSalaryRange, timeAgo } from "@/lib/utils";
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Calendar,
  FileText,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await requireUser("/dashboard");
  const db = await getDb();
  const uid = session.user.id;

  const [completionData, recommended, appsByStatus, upcomingInterviews, savedCount, recentApps] = await Promise.all([
    getProfileCompletion(db, uid),
    getRecommendedJobs(uid, 6),
    db
      .select({ status: schema.applications.status, value: sql<number>`count(*)::int` })
      .from(schema.applications)
      .where(eq(schema.applications.userId, uid))
      .groupBy(schema.applications.status),
    db
      .select()
      .from(schema.interviews)
      .where(and(eq(schema.interviews.userId, uid), eq(schema.interviews.status, "scheduled")))
      .orderBy(schema.interviews.scheduledAt)
      .limit(3),
    db.select({ value: sql<number>`count(*)::int` }).from(schema.savedJobs).where(eq(schema.savedJobs.userId, uid)),
    db.select().from(schema.applications).where(eq(schema.applications.userId, uid)).orderBy(desc(schema.applications.updatedAt)).limit(5),
  ]);
  const completion = completionData.completion;

  const totalApps = appsByStatus.reduce((acc, r) => acc + Number(r.value), 0);
  const interviewsCount = Number(appsByStatus.find((r) => r.status === "interview")?.value ?? 0);
  const offersCount = Number(appsByStatus.find((r) => r.status === "offer")?.value ?? 0);
  const statusMap = new Map(appsByStatus.map((r) => [r.status, Number(r.value)]));

  const topMissing = topMissingSkills(
    recommended.map((r) => r.match?.skills.missing ?? []).slice(0, 8)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session.user.name.split(" ")[0]} 👋`}
        description="Here's where your job search stands today."
        actions={
          <>
            <Button asChild variant="outline"><Link href="/jobs/recommended"><Sparkles className="size-4" /> Recommended</Link></Button>
            <Button asChild><Link href="/jobs">Find jobs</Link></Button>
          </>
        }
      />

      {!session.user.emailVerified && (
        <Card className="border-warning/40 bg-warning-soft/40">
          <CardContent className="flex items-center gap-3">
            <FileText className="text-warning size-5" />
            <p className="text-sm">Your email is not verified yet. Check your inbox — in development, read the link in the <Link className="font-medium underline" href="/dev/mailbox">Dev Mailbox</Link>.</p>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Profile strength" value={`${completion.percent}%`} icon={Target} tone={completion.percent >= 80 ? "success" : "default"} hint={<Link href="/profile" className="hover:underline">Complete your profile</Link>} />
        <StatCard title="Applications" value={totalApps} icon={Briefcase} hint={`${interviewsCount} in interview stage`} />
        <StatCard title="Saved jobs" value={Number(savedCount[0]?.value ?? 0)} icon={Bookmark} tone="violet" hint={<Link href="/jobs/saved" className="hover:underline">View saved</Link>} />
        <StatCard title="Interviews scheduled" value={upcomingInterviews.length} icon={Calendar} tone="warning" hint={offersCount ? `${offersCount} offer${offersCount > 1 ? "s" : ""} 🎉` : "Keep going!"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recommended jobs */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="text-primary size-4" /> Recommended for you</CardTitle>
              <CardDescription>Ranked by skill match and Pakistan eligibility.</CardDescription>
              <CardAction>
                <Button asChild variant="ghost" size="sm"><Link href="/jobs/recommended">View all <ArrowRight className="size-4" /></Link></Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {recommended.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="No recommendations yet"
                  description="Complete your profile and preferences to unlock personalised matches."
                  action={<Button asChild><Link href="/profile">Complete profile</Link></Button>}
                />
              ) : (
                <div className="space-y-3">
                  {recommended.slice(0, 4).map(({ job, company, match, textRelevance, saved }) => (
                    <Link key={job.id} href={`/jobs/${job.slug}`} className="block rounded-lg border p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/30">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{job.title}</p>
                          <p className="text-muted-foreground truncate text-sm">{company.name} · {job.locationCity ?? "Remote"} · {workplaceLabel(job.workplace)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {match && (
                            <Badge variant={match.level === "strong" ? "success" : match.level === "good" ? "accent" : match.level === "fair" ? "warning" : "muted"}>
                              {match.score}% match
                            </Badge>
                          )}
                          {textRelevance && <Badge variant="outline">Text {textRelevance.similarityPercent}% · TF-IDF</Badge>}
                          <Badge variant={job.pakEligibility === "confirmed" ? "success" : job.pakEligibility === "not_eligible" ? "destructive" : job.pakEligibility === "likely" ? "accent" : "warning"}>
                            {PAK_ELIGIBILITY[job.pakEligibility ?? "unknown"].label}
                          </Badge>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent applications */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Recent application activity</CardTitle>
              <CardAction><Button asChild variant="ghost" size="sm"><Link href="/applications">Tracker <ArrowRight className="size-4" /></Link></Button></CardAction>
            </CardHeader>
            <CardContent>
              {recentApps.length === 0 ? (
                <EmptyState icon={Briefcase} title="No applications yet" description="When you apply to jobs (or log them manually), they appear here." action={<Button asChild variant="outline"><Link href="/jobs">Browse jobs</Link></Button>} />
              ) : (
                <div className="divide-y">
                  {recentApps.map((a) => {
                    const statusMeta = APPLICATION_STATUSES.find((s) => s.value === a.status);
                    return (
                      <div key={a.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{a.jobTitle}</p>
                          <p className="text-muted-foreground truncate text-xs">{a.companyName} · updated {timeAgo(a.updatedAt)}</p>
                        </div>
                        <Badge style={{ backgroundColor: `${statusMeta?.color}18`, color: statusMeta?.color }} variant="outline" className="border-transparent">
                          {applicationStatusLabel(a.status)}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          {/* Profile completion */}
          <Card>
            <CardHeader>
              <CardTitle>Profile strength</CardTitle>
              <CardDescription>{completion.percent}% complete</CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={completion.percent} className="mb-4" />
              <div className="space-y-2.5">
                {completion.steps.map((s) => (
                  <div key={s.key} className="flex items-center justify-between text-sm">
                    <span className={s.done ? "" : "text-muted-foreground"}>{s.label}</span>
                    {s.done ? (
                      <Badge variant="success" className="text-[11px]">Done</Badge>
                    ) : (
                      <Link href={`/profile?step=${s.step}`} className="text-xs font-medium text-primary hover:underline">Complete →</Link>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Application funnel */}
          <Card>
            <CardHeader>
              <CardTitle>Application funnel</CardTitle>
              <CardDescription>Live from your tracker</CardDescription>
            </CardHeader>
            <CardContent>
              {totalApps === 0 ? (
                <p className="text-muted-foreground text-sm">Add applications to see your funnel.</p>
              ) : (
                <div className="space-y-3">
                  {APPLICATION_STATUSES.filter((s) => ["applied", "assessment", "interview", "offer"].includes(s.value)).map((s) => {
                    const v = statusMap.get(s.value) ?? 0;
                    return (
                      <div key={s.value}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="font-medium">{s.label}</span>
                          <span className="text-muted-foreground tabular">{v}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted">
                          <div className="h-full rounded-full" style={{ width: `${Math.max(4, (v / Math.max(1, totalApps)) * 100)}%`, backgroundColor: s.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming interviews */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming interviews</CardTitle>
              <CardAction><Button asChild variant="ghost" size="sm"><Link href="/interviews">All</Link></Button></CardAction>
            </CardHeader>
            <CardContent>
              {upcomingInterviews.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nothing scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingInterviews.map((iv) => (
                    <div key={iv.id} className="rounded-lg border p-3">
                      <p className="text-sm font-medium">{iv.jobTitle}</p>
                      <p className="text-muted-foreground text-xs">{iv.companyName}</p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-warning">
                        <Calendar className="size-3.5" />
                        {new Date(iv.scheduledAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Missing skills */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><TrendingUp className="text-primary size-4" /> Skills to learn next</CardTitle>
              <CardDescription>Most-requested skills missing from your profile</CardDescription>
            </CardHeader>
            <CardContent>
              {topMissing.length === 0 ? (
                <p className="text-muted-foreground text-sm">No missing skills in your top matches — nice!</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {topMissing.map((s) => (
                    <Badge key={s.skill} variant="warning" className="text-xs">{s.skill} <span className="opacity-60">×{s.count}</span></Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
