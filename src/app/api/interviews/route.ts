import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, readJsonBody, rejectCrossSite } from "@/lib/api";
import { interviewSchema } from "@/lib/validation";
import { notify } from "@/lib/notifications";
import { z } from "zod";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);

  const parsed = await parseJson(req, interviewSchema);
  if (parsed.error) return parsed.error;
  const data = parsed.data;

  const db = await getDb();
  const [row] = await db
    .insert(schema.interviews)
    .values({
      userId: session.user.id,
      applicationId: data.applicationId ?? null,
      jobTitle: data.jobTitle,
      companyName: data.companyName,
      scheduledAt: new Date(data.scheduledAt),
      type: data.type,
      locationOrLink: data.locationOrLink || null,
      contactPerson: data.contactPerson || null,
      notes: data.notes || null,
      status: data.status,
    })
    .returning();

  if (data.applicationId) {
    await db
      .update(schema.applications)
      .set({ interviewAt: new Date(data.scheduledAt), status: "interview", updatedAt: new Date() })
      .where(and(eq(schema.applications.id, data.applicationId), eq(schema.applications.userId, session.user.id)));
  }

  await notify(session.user.id, {
    type: "interview_reminder",
    title: `Interview: ${data.jobTitle} at ${data.companyName}`,
    body: `Scheduled for ${new Date(data.scheduledAt).toLocaleString("en-PK")}. Add prep notes on the interviews page.`,
    link: "/interviews",
  });

  return ok({ id: row.id }, 201);
}

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  scheduledAt: z.string().optional(),
  notes: z.string().max(1500).optional(),
  locationOrLink: z.string().max(300).optional(),
});

export async function PATCH(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);

  const parsed = await parseJson(req, patchSchema);
  if (parsed.error) return parsed.error;
  const { id, ...updates } = parsed.data;

  const db = await getDb();
  const set: Record<string, unknown> = { updatedAt: new Date() };
  if (updates.status) set.status = updates.status;
  if (updates.scheduledAt) set.scheduledAt = new Date(updates.scheduledAt);
  if (updates.notes !== undefined) set.notes = updates.notes;
  if (updates.locationOrLink !== undefined) set.locationOrLink = updates.locationOrLink;

  const [row] = await db
    .update(schema.interviews)
    .set(set)
    .where(and(eq(schema.interviews.id, id), eq(schema.interviews.userId, session.user.id)))
    .returning();
  if (!row) return fail("Interview not found.", 404);
  return ok({ interview: row });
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
  if (typeof id !== "string" || !z.string().uuid().safeParse(id).success) return fail("A valid interview id is required.", 422);
  const db = await getDb();
  await db.delete(schema.interviews).where(and(eq(schema.interviews.id, id), eq(schema.interviews.userId, session.user.id)));
  return ok({ deleted: true });
}
