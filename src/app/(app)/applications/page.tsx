import { desc, eq, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { ApplicationsBoard, type AppRow } from "@/components/app/applications-board";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export const metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  const session = await requireUser("/applications");
  const db = await getDb();

  const apps = await db
    .select({
      id: schema.applications.id,
      jobId: schema.applications.jobId,
      jobSlug: schema.jobs.slug,
      companyName: schema.applications.companyName,
      jobTitle: schema.applications.jobTitle,
      jobUrl: schema.applications.jobUrl,
      status: schema.applications.status,
      source: schema.applications.source,
      appliedAt: schema.applications.appliedAt,
      interviewAt: schema.applications.interviewAt,
      followUpAt: schema.applications.followUpAt,
      notes: schema.applications.notes,
      updatedAt: schema.applications.updatedAt,
    })
    .from(schema.applications)
    .leftJoin(schema.jobs, eq(schema.applications.jobId, schema.jobs.id))
    .where(eq(schema.applications.userId, session.user.id))
    .orderBy(desc(schema.applications.updatedAt));

  const events = apps.length
    ? await db
        .select()
        .from(schema.applicationEvents)
        .where(inArray(schema.applicationEvents.applicationId, apps.map((a) => a.id)))
        .orderBy(schema.applicationEvents.createdAt)
    : [];

  const rows: AppRow[] = apps.map((a) => ({
    ...a,
    updatedAt: a.updatedAt.toISOString(),
    appliedAt: a.appliedAt?.toISOString() ?? null,
    interviewAt: a.interviewAt?.toISOString() ?? null,
    followUpAt: a.followUpAt?.toISOString() ?? null,
    events: events
      .filter((e) => e.applicationId === a.id)
      .map((e) => ({ id: e.id, fromStatus: e.fromStatus, toStatus: e.toStatus, note: e.note, createdAt: e.createdAt.toISOString() })),
  }));

  const applied = rows.filter((r) => r.status !== "planned").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application tracker"
        description={`${rows.length} logged · ${applied} submitted. Click a role for notes and history; use the status menu or kanban to move applications forward.`}
        actions={<Button asChild variant="outline"><Link href="/applications/toolkit">Application toolkit</Link></Button>}
      />
      <ApplicationsBoard rows={rows} />
    </div>
  );
}
