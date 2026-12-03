import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

const messageSchema = z.object({ conversationId: z.string().uuid().optional(), message: z.string().trim().min(2).max(3000) });

function offlineReply(message: string): string {
  const q = message.toLowerCase();
  if (/cover letter|coverletter|letter/.test(q)) return "I can help you prepare an honest cover letter draft. Start with the role and company, then add one relevant project or work example and why it fits. Keep the draft editable and verify every claim before using it. Open Resume Studio to review your saved profile details.";
  if (/interview|mock|question/.test(q)) return "For interview practice, use this structure: (1) set the situation briefly, (2) explain your own task, (3) describe the actions you took, (4) share the measurable result, and (5) say what you learned. Try one real example from a project or internship. Open Interview Prep to save practice answers.";
  if (/skill|roadmap|learn|gap/.test(q)) return "A practical next step is to pick one target role, compare its listed skills with your profile, and work through one focused project for the largest gap. Your skill-gap page can make a trackable plan from the current job catalog.";
  if (/resume|cv|ats/.test(q)) return "Keep your resume factual and easy to scan: clear contact details, concise role-specific summary, evidence in experience or projects, and the skills you can demonstrate. The ATS analyzer uses a transparent heuristic against listed job skills; it cannot predict an employer’s ATS result.";
  if (/eligible|pakistan|remote|visa/.test(q)) return "Check the job’s eligibility card and read the evidence behind it. ‘Remote’ alone does not confirm that Pakistan-based applicants are accepted. If the listing does not say, contact the employer before spending time on an application.";
  return "I’m the offline JobPilot guide. I can help you plan a resume improvement, practice an interview answer, assess listed job skills, or organize your next learning step. Ask about one of those areas and I’ll suggest a practical next action.";
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const db = await getDb();
  const conversationId = new URL(req.url).searchParams.get("conversationId");
  if (conversationId) {
    const [conversation] = await db.select().from(schema.assistantConversations).where(and(eq(schema.assistantConversations.id, conversationId), eq(schema.assistantConversations.userId, session.user.id))).limit(1);
    if (!conversation) return fail("Conversation not found.", 404);
    const messages = await db.select().from(schema.assistantMessages).where(eq(schema.assistantMessages.conversationId, conversation.id)).orderBy(schema.assistantMessages.createdAt);
    return ok({ conversation, messages });
  }
  const conversations = await db.select().from(schema.assistantConversations).where(eq(schema.assistantConversations.userId, session.user.id)).orderBy(desc(schema.assistantConversations.updatedAt)).limit(20);
  return ok(conversations);
}

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, messageSchema);
  if (parsed.error) return parsed.error;
  const db = await getDb();
  let conversationId = parsed.data.conversationId;
  if (conversationId) {
    const [owned] = await db.select({ id: schema.assistantConversations.id }).from(schema.assistantConversations).where(and(eq(schema.assistantConversations.id, conversationId), eq(schema.assistantConversations.userId, session.user.id))).limit(1);
    if (!owned) return fail("Conversation not found.", 404);
  } else {
    const title = parsed.data.message.replace(/\s+/g, " ").slice(0, 60);
    const [created] = await db.insert(schema.assistantConversations).values({ userId: session.user.id, title }).returning({ id: schema.assistantConversations.id });
    conversationId = created.id;
  }
  const reply = offlineReply(parsed.data.message);
  const [userMessage, assistantMessage] = await Promise.all([
    db.insert(schema.assistantMessages).values({ conversationId, role: "user", content: parsed.data.message, provider: "offline" }).returning(),
    db.insert(schema.assistantMessages).values({ conversationId, role: "assistant", content: reply, provider: "offline" }).returning(),
  ]);
  await db.update(schema.assistantConversations).set({ updatedAt: new Date() }).where(eq(schema.assistantConversations.id, conversationId));
  return ok({ conversationId, messages: [userMessage[0], assistantMessage[0]], provider: "offline" }, 201);
}
