import { eq, lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

/**
 * Fixed-window rate limiter persisted in Postgres so it also works across serverless instances.
 * Keys look like `login:<ip>` or `register:<email>`.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const db = await getDb();
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowMs);
  const [row] = await db.select().from(schema.rateLimits).where(eq(schema.rateLimits.key, key));

  if (!row || row.windowStart < windowStart) {
    await db
      .insert(schema.rateLimits)
      .values({ key, count: 1, windowStart: now })
      .onConflictDoUpdate({ target: schema.rateLimits.key, set: { count: 1, windowStart: now } });
    // Opportunistic cleanup so the table never grows unbounded
    if (Math.random() < 0.02) {
      await db.delete(schema.rateLimits).where(lt(schema.rateLimits.windowStart, new Date(now.getTime() - 86_400_000)));
    }
    return { ok: true, remaining: limit - 1, retryAfterSec: Math.ceil(windowMs / 1000) };
  }

  if (row.count >= limit) {
    const retryAfterMs = row.windowStart.getTime() + windowMs - now.getTime();
    return { ok: false, remaining: 0, retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  await db
    .update(schema.rateLimits)
    .set({ count: sql`${schema.rateLimits.count} + 1` })
    .where(eq(schema.rateLimits.key, key));
  return { ok: true, remaining: limit - row.count - 1, retryAfterSec: Math.ceil(windowMs / 1000) };
}
