import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession, setSessionCookie, isPathAllowed, cleanupAuthTables } from "@/lib/auth";
import { rateLimit } from "@/lib/security";
import { clientIp, fail, ok, parseJson, rejectCrossSite, userAgent } from "@/lib/api";
import { loginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;

  const parsed = await parseJson(req, loginSchema);
  if (parsed.error) return parsed.error;
  const { email, password, next } = parsed.data;

  const ip = clientIp(req);
  const ipLimit = await rateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
  const emailLimit = await rateLimit(`login:email:${email}`, 8, 15 * 60 * 1000);
  if (!ipLimit.ok || !emailLimit.ok) {
    return fail(`Too many login attempts. Try again in ${Math.ceil(Math.max(ipLimit.retryAfterSec, emailLimit.retryAfterSec) / 60)} minutes.`, 429);
  }

  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid) {
    return fail("Incorrect email or password.", 401);
  }
  if (user.status === "suspended") {
    return fail("This account has been suspended. Contact support if you believe this is a mistake.", 403);
  }

  const session = await createSession(user.id, { userAgent: userAgent(req), ip });
  await setSessionCookie(session.token, session.expiresAt);
  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
  cleanupAuthTables().catch(() => {});

  const target = next && isPathAllowed(next) ? next : user.role === "admin" ? "/admin" : "/dashboard";
  return ok({ next: target, role: user.role, emailVerified: Boolean(user.emailVerifiedAt) });
}
