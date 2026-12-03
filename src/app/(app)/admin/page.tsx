import { count, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Admin Console" };

const sections = [
  ["Users", "Review accounts and manage access.", "/admin/users"],
  ["Jobs", "Review listings, feature roles, and archive stale records.", "/admin/jobs"],
  ["Reports", "Review job reports from candidates.", "/admin/reports"],
  ["Contact messages", "Review and resolve inbound messages.", "/admin/messages"],
  ["Audit log", "Inspect recent administrative activity.", "/admin/audit"],
] as const;

export default async function AdminDashboardPage() {
  await requireAdmin();
  const db = await getDb();
  const [users, candidates, jobs, publishedJobs, reports, openReports, messages, newMessages, recentAudit] = await Promise.all([
    db.select({ value: count() }).from(schema.users),
    db.select({ value: count() }).from(schema.users).where(eq(schema.users.role, "candidate")),
    db.select({ value: count() }).from(schema.jobs),
    db.select({ value: count() }).from(schema.jobs).where(eq(schema.jobs.status, "published")),
    db.select({ value: count() }).from(schema.reports),
    db.select({ value: count() }).from(schema.reports).where(eq(schema.reports.status, "open")),
    db.select({ value: count() }).from(schema.contactMessages),
    db.select({ value: count() }).from(schema.contactMessages).where(eq(schema.contactMessages.status, "new")),
    db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt)).limit(8),
  ]);
  const metrics = [
    ["Total users", users[0]?.value ?? 0, `${candidates[0]?.value ?? 0} candidates`],
    ["Published jobs", publishedJobs[0]?.value ?? 0, `${jobs[0]?.value ?? 0} total listings`],
    ["Open reports", openReports[0]?.value ?? 0, `${reports[0]?.value ?? 0} total reports`],
    ["New messages", newMessages[0]?.value ?? 0, `${messages[0]?.value ?? 0} total messages`],
  ] as const;
  return <div className="space-y-6">
    <PageHeader title="Admin console" description="Platform operations and moderation. Admin actions are audited." badge={<Badge variant="destructive">Restricted</Badge>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value, hint]) => <Card key={label}><CardHeader className="pb-2"><CardDescription>{label}</CardDescription><CardTitle className="text-3xl tabular-nums">{value}</CardTitle></CardHeader><CardContent className="text-muted-foreground text-xs">{hint}</CardContent></Card>)}</div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{sections.map(([title, description, href]) => <Link key={href} href={href} className="group"><Card className="h-full transition-colors group-hover:border-primary/50"><CardHeader><CardTitle className="text-base">{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader><CardContent><span className="text-primary text-sm font-medium">Open section →</span></CardContent></Card></Link>)}</div>
    <Card><CardHeader><CardTitle>Recent administrative activity</CardTitle><CardDescription>Latest recorded actions.</CardDescription></CardHeader><CardContent className="divide-y">{recentAudit.length ? recentAudit.map((entry) => <div key={entry.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{entry.action} · {entry.entityType ?? "platform"}</span><span className="text-muted-foreground">{entry.createdAt.toLocaleString()}</span></div>) : <p className="text-muted-foreground text-sm">No administrative activity recorded yet.</p>}</CardContent></Card>
  </div>;
}
