import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, readJsonBody, rejectCrossSite } from "@/lib/api";
import { applicationSchema, applicationPatchSchema } from "@/lib/validation";
import { notify } from "@/lib/notifications";
import { applicationStatusLabel } from "@/lib/constants";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  if (session.user.role !== "candidate") return fail("Only candidates can track applications.", 403);

  const parsed = await parseJson(req, applicationSchema);
  if (parsed.error) return parsed.error;
  const data = parsed.data;

  const db = await getDb();
  let companyName = data.companyName;
  let jobTitle = data.jobTitle;
  let jobUrl = data.jobUrl || null;

  if (data.jobId) {
    const [row] = await db
      .select({ title: schema.jobs.title, company: schema.companies.name, url: schema.jobs.applyUrl })
      .from(schema.jobs)
      .innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
      .where(eq(schema.jobs.id, data.jobId))
      .limit(1);
    if (!row) return fail("Job not found.", 404);
    companyName = row.company;
    jobTitle = row.title;
    jobUrl = jobUrl ?? row.url ?? null;
  }

  const [app] = await db
    .insert(schema.applications)
    .values({
      userId: session.user.id,
      jobId: data.jobId ?? null,
      resumeId: data.resumeId ?? null,
      companyName,
      jobTitle,
      jobUrl,
      status: data.status,
      source: data.source,
      appliedAt: data.status !== "planned" ? (data.appliedAt ?? new Date()) : (data.appliedAt ?? null),
      interviewAt: data.interviewAt ?? null,
      followUpAt: data.followUpAt ?? null,
      salaryOffered: data.salaryOffered ?? null,
      notes: data.notes || null,
    })
    .returning();

  await db.insert(schema.applicationEvents).values({
    applicationId: app.id,
    fromStatus: null,
    toStatus: app.status,
    note: data.jobId ? "Added from JobPilot" : "Added manually",
  });

  if (app.interviewAt) {
    await db.insert(schema.interviews).values({
      userId: session.user.id,
      applicationId: app.id,
      jobTitle: app.jobTitle,
      companyName: app.companyName,
      scheduledAt: app.interviewAt,
      type: "video",
      notes: "Created from application",
    });
  }

  if (app.status === "applied") {
    await notify(session.user.id, {
      type: "application_reminder",
      title: `Follow up on ${companyName}`,
      body: `Set a reminder to follow up on your ${jobTitle} application in about a week.`,
      link: "/applications",
    });
  }

  return ok({ id: app.id, status: app.status }, 201);
}

export async function PATCH(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);

  const parsed = await parseJson(req, z.object({ id: z.string().uuid() }).and(applicationPatchSchema));
  if (parsed.error) return parsed.error;
  const body = parsed.data;

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(schema.applications)
    .where(and(eq(schema.applications.id, body.id), eq(schema.applications.userId, session.user.id)))
    .limit(1);
  if (!existing) return fail("Application not found.", 404);

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.companyName !== undefined) updates.companyName = parsed.data.companyName;
  if (parsed.data.jobTitle !== undefined) updates.jobTitle = parsed.data.jobTitle;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;
  if (parsed.data.appliedAt !== undefined) updates.appliedAt = parsed.data.appliedAt;
  if (parsed.data.interviewAt !== undefined) updates.interviewAt = parsed.data.interviewAt;
  if (parsed.data.followUpAt !== undefined) updates.followUpAt = parsed.data.followUpAt;
  if (parsed.data.salaryOffered !== undefined) updates.salaryOffered = parsed.data.salaryOffered;

  const [updated] = await db.update(schema.applications).set(updates).where(eq(schema.applications.id, existing.id)).returning();

  if (parsed.data.status && parsed.data.status !== existing.status) {
    await db.insert(schema.applicationEvents).values({
      applicationId: existing.id,
      fromStatus: existing.status,
      toStatus: parsed.data.status,
      note: null,
    });
    if (parsed.data.status === "interview") {
      await notify(session.user.id, {
        type: "interview_reminder",
        title: `Interview stage: ${existing.jobTitle}`,
        body: "Add the interview date so we can remind you.",
        link: "/interviews",
      });
    }
    if (parsed.data.status === "offer") {
      await notify(session.user.id, {
        type: "application_status",
        title: `🎉 Offer from ${existing.companyName}`,
        body: `Mark the offer details in your tracker for ${applicationStatusLabel("offer")} stage.`,
        link: "/applications",
      });
    }
  }

  return ok({ application: updated });
}

export async function DELETE(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const url = new URL(req.url);
  const bodyResult = await readJsonBody(req, { allowEmpty: true });
  if (bodyResult.error) return bodyResult.error;
  const body = bodyResult.data && typeof bodyResult.data === "object" ? bodyResult.data as { id?: unknown } : {};
  const id = url.searchParams.get("id") ?? body.id;
  if (typeof id !== "string" || !z.string().uuid().safeParse(id).success) return fail("A valid application id is required.", 422);
  const db = await getDb();
  await db.delete(schema.applications).where(and(eq(schema.applications.id, id), eq(schema.applications.userId, session.user.id)));
  return ok({ deleted: true });
}
