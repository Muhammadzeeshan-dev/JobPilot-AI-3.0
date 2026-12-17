import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createSession, createVerificationToken, setSessionCookie, cleanupAuthTables } from "@/lib/auth";
import { emailTemplates, deliver } from "@/lib/email";
import { rateLimit } from "@/lib/security";
import { clientIp, fail, ok, parseJson, rejectCrossSite, userAgent } from "@/lib/api";
import { registerSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;

  const ip = clientIp(req);
  const limit = await rateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return fail(`Too many registration attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`, 429);
  }

  const parsed = await parseJson(req, registerSchema);
  if (parsed.error) return parsed.error;
  const { name, email, password } = parsed.data;

  const db = await getDb();
  const existing = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (existing[0]) {
    return fail("An account with this email already exists. Try logging in instead.", 409);
  }

  const [user] = await db
    .insert(schema.users)
    .values({ email, name, passwordHash: await hashPassword(password), role: "candidate" })
    .returning({ id: schema.users.id });

  await Promise.all([
    db.insert(schema.candidateProfiles).values({ userId: user.id }),
    db.insert(schema.userSettings).values({ userId: user.id }),
  ]);

  const token = await createVerificationToken(user.id, "verify_email");
  const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"; const appUrl = rawAppUrl.startsWith("http") ? rawAppUrl : "https://" + rawAppUrl;
  const verifyUrl = `${appUrl}/verify-email?token=${token}`;
  const template = emailTemplates.verifyEmail(name, verifyUrl);
  await deliver(template, email).catch((err) => console.error("[email] verify send failed:", err));

  const session = await createSession(user.id, { userAgent: userAgent(req), ip });
  await setSessionCookie(session.token, session.expiresAt);
  cleanupAuthTables().catch(() => {});

  return ok({ userId: user.id, email, verificationEmailSent: true, next: "/onboarding" }, 201);
}
