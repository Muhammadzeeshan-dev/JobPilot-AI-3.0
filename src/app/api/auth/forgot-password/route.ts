import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { createVerificationToken } from "@/lib/auth";
import { emailTemplates, deliver } from "@/lib/email";
import { rateLimit } from "@/lib/security";
import { clientIp, fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { forgotPasswordSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;

  const parsed = await parseJson(req, forgotPasswordSchema);
  if (parsed.error) return parsed.error;
  const { email } = parsed.data;

  const ip = clientIp(req);
  const limit = await rateLimit(`forgot:${ip}:${email}`, 3, 60 * 60 * 1000);
  if (!limit.ok) {
    return fail(`Too many reset requests. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`, 429);
  }

  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);

  // Always return success so attackers cannot probe which emails exist.
  if (user && user.status === "active") {
    const token = await createVerificationToken(user.id, "reset_password");
    const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"; const appUrl = rawAppUrl.startsWith("http") ? rawAppUrl : "https://" + rawAppUrl;
    const resetUrl = `${appUrl}/reset-password?token=${token}`;
    const template = emailTemplates.resetPassword(user.name, resetUrl);
    await deliver(template, email).catch((err) => console.error("[email] reset send failed:", err));
  }

  return ok({
    message: "If an account exists for this email, a reset link has been sent. In development, read it in the Dev Mailbox at /dev/mailbox.",
  });
}
