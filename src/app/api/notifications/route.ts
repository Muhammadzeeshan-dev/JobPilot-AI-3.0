import { desc, eq, isNull, and, count } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const db = await getDb();
  const items = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, session.user.id))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(50);
  const [unreadRow] = await db
    .select({ value: count() })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, session.user.id), isNull(schema.notifications.readAt)));
  return ok({ items, unread: Number(unreadRow.value) });
}

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Unauthorized", 401);
  const parsed = await parseJson(req, z.object({ ids: z.array(z.string().uuid()).max(50).optional(), all: z.boolean().optional() }));
  if (parsed.error) return parsed.error;
  const body = parsed.data;
  const db = await getDb();
  const now = new Date();
  if (body.all) {
    await db.update(schema.notifications).set({ readAt: now }).where(and(eq(schema.notifications.userId, session.user.id), isNull(schema.notifications.readAt)));
  } else if (Array.isArray(body.ids) && body.ids.length) {
    for (const id of body.ids) {
      await db
        .update(schema.notifications)
        .set({ readAt: now })
        .where(and(eq(schema.notifications.id, id), eq(schema.notifications.userId, session.user.id), isNull(schema.notifications.readAt)));
    }
  }
  return ok({ success: true });
}
