import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { AdminActionButton } from "@/components/admin/admin-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin · Reports" };

export default async function AdminReportsPage() {
  await requireAdmin();
  const db = await getDb();
  const reports = await db.select({ id: schema.reports.id, type: schema.reports.type, details: schema.reports.details, status: schema.reports.status, resolution: schema.reports.resolution, createdAt: schema.reports.createdAt, jobTitle: schema.jobs.title, slug: schema.jobs.slug })
    .from(schema.reports).leftJoin(schema.jobs, eq(schema.reports.jobId, schema.jobs.id)).orderBy(desc(schema.reports.createdAt)).limit(100);
  return <div className="space-y-6"><PageHeader title="Job reports" description={`${reports.length} most recent reports. Record a resolution when a report is closed.`} /><Card><CardHeader><CardTitle>Reports</CardTitle><CardDescription>Preserve report history; resolution actions are stored in the audit log.</CardDescription></CardHeader><CardContent className="divide-y">{reports.length ? reports.map((report) => <div key={report.id} className="space-y-3 py-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{report.type.replaceAll("_", " ")} · {report.jobTitle ?? "Deleted listing"}</p><p className="text-muted-foreground text-xs">{report.createdAt.toLocaleString()} {report.slug ? `· /jobs/${report.slug}` : ""}</p></div><Badge variant={report.status === "open" ? "warning" : report.status === "resolved" ? "success" : "muted"}>{report.status}</Badge></div><p className="text-sm">{report.details}</p>{report.resolution && <p className="text-muted-foreground text-sm">Resolution: {report.resolution}</p>}<div className="flex flex-wrap gap-2">{(["in_review", "resolved", "dismissed"] as const).map((status) => <AdminActionButton key={status} action="report.resolve" payload={{ reportId: report.id, status }} label={status.replace("_", " ")} variant={status === "resolved" ? "secondary" : "outline"} />)}</div></div>) : <p className="text-muted-foreground py-8 text-center text-sm">No reports submitted yet.</p>}</CardContent></Card></div>;
}
