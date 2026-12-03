import { clearSessionCookie, destroySession, getSession } from "@/lib/auth";
import { ok, rejectCrossSite } from "@/lib/api";

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (session) {
    await destroySession(session.sessionId, session.user.id);
  }
  await clearSessionCookie();
  return ok({ loggedOut: true });
}
