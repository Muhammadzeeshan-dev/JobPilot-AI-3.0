import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { getDb, schema } from "@/lib/db";

const questionBank: Record<"technical" | "behavioral" | "hr" | "situational", string[]> = {
  technical: ["Describe a technical problem you solved in a project. What options did you consider, and why did you choose your approach?", "How do you test a change before releasing it? Describe a real example.", "Explain a technical concept from your target role to a non-technical teammate."],
  behavioral: ["Tell me about a time you received difficult feedback. What did you change afterward?", "Describe a project where you had to collaborate with someone who had a different approach.", "Tell me about a mistake you made and how you handled it."],
  hr: ["What kind of work environment helps you do your best work?", "What are you looking for in your next role, and why?", "What is one skill you are actively developing?"],
  situational: ["A deadline is at risk because requirements changed. What would you do first?", "You discover a bug shortly before a release. How would you communicate and respond?", "Two teammates disagree about a design decision. How would you help the group move forward?"],
};
const createSchema = z.object({ role: z.string().trim().min(2).max(120), category: z.enum(["technical", "behavioral", "hr", "situational"]), difficulty: z.enum(["easy", "medium", "hard"]) });
const answerSchema = z.object({ id: z.string().uuid(), answer: z.string().trim().min(10).max(6000) });

export async function GET() {
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const db = await getDb();
  const items = await db.select().from(schema.interviewPractices).where(eq(schema.interviewPractices.userId, session.user.id)).orderBy(desc(schema.interviewPractices.createdAt)).limit(30);
  return ok(items);
}

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  if (session.user.role !== "candidate") return fail("Candidate account required.", 403);
  const parsed = await parseJson(req, createSchema);
  if (parsed.error) return parsed.error;
  const choices = questionBank[parsed.data.category];
  const question = choices[Math.floor(Math.random() * choices.length)];
  const db = await getDb();
  const [practice] = await db.insert(schema.interviewPractices).values({ userId: session.user.id, role: parsed.data.role, category: parsed.data.category, difficulty: parsed.data.difficulty, question }).returning();
  return ok(practice, 201);
}

export async function PUT(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await getSession();
  if (!session) return fail("Sign in required.", 401);
  const parsed = await parseJson(req, answerSchema);
  if (parsed.error) return parsed.error;
  const words = parsed.data.answer.split(/\s+/).filter(Boolean);
  const answer = parsed.data.answer.toLowerCase();
  const hasSituation = /situation|when|while|project|team/.test(answer);
  const hasAction = /i (built|created|led|tested|changed|fixed|worked|analysed|analyzed|designed|delivered|decided)/.test(answer);
  const hasResult = /result|improved|reduced|increased|learned|delivered|saved|completed/.test(answer);
  const score = Math.min(100, Math.round(Math.min(words.length / 100, 1) * 50 + (hasSituation ? 15 : 0) + (hasAction ? 20 : 0) + (hasResult ? 15 : 0)));
  const strengths = [words.length >= 80 ? "Your answer includes enough detail to review." : "You have a clear starting point; add one concrete example.", ...(hasAction ? ["You describe actions you personally took."] : []), ...(hasResult ? ["You mention an outcome or learning."] : [])];
  const improvements = [!hasSituation ? "Give a brief context so the interviewer understands the situation." : "Keep the context brief and focused on your role.", !hasAction ? "Explain what you personally did, step by step." : "Make your decisions and contribution explicit.", !hasResult ? "Finish with the result or what you learned." : "Add a concrete measure if you can support it."];
  const feedback = { score, strengths, improvements, sampleAnswer: "Use your own experience: Situation → Task → Action → Result → Learning. Replace this structure with truthful details; do not invent metrics or responsibilities." };
  const db = await getDb();
  const [updated] = await db.update(schema.interviewPractices).set({ answer: parsed.data.answer, feedback }).where(and(eq(schema.interviewPractices.id, parsed.data.id), eq(schema.interviewPractices.userId, session.user.id))).returning();
  if (!updated) return fail("Practice session not found.", 404);
  return ok(updated);
}
