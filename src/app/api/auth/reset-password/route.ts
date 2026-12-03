import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { consumeVerificationToken, destroyAllUserSessions } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { emailTemplates, deliver } from "@/lib/email";
import { notify } from "@/lib/notifications";
import { rateLimit } from "@/lib/security";
import { clientIp, fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;

  const parsed = await parseJson(req, resetPasswordSchema);
  if (parsed.error) return parsed.error;
  const { token, password } = parsed.data;

  const ip = clientIp(req);
  const limit = await rateLimit(`reset:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.ok) return fail("Too many attempts. Try again later.", 429);

  const userId = await consumeVerificationToken(token, "reset_password");
  if (!userId) {
    return fail("This reset link is invalid, already used, or expired. Request a new one.", 400);
  }

  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (!user) return fail("Account not found.", 404);

  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(password), updatedAt: new Date() })
    .where(eq(schema.users.id, userId));
  await destroyAllUserSessions(userId); // log out everywhere after a reset

  await deliver(emailTemplates.passwordChanged(user.name), user.email).catch(() => {});
  await notify(userId, { type: "security", title: "Your password was changed", body: "If this wasn't you, reset your password immediately.", link: "/settings" });

  return ok({ message: "Password updated. You can now log in with your new password." });
}
