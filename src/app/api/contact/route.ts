import { NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { rateLimit } from "@/lib/security";
import { clientIp, fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { z } from "zod";

const contactApiSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  topic: z.enum(["general", "feedback", "bug", "data_issue", "partnership"]).default("general"),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(3000),
});

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;

  const ip = clientIp(req);
  const limit = await rateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) return fail(`Too many messages. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`, 429);

  const parsed = await parseJson(req, contactApiSchema);
  if (parsed.error) return parsed.error;

  const db = await getDb();
  await db.insert(schema.contactMessages).values({
    name: parsed.data.name,
    email: parsed.data.email,
    subject: `[${parsed.data.topic}] ${parsed.data.subject}`,
    message: parsed.data.message,
  });
  return ok({ message: "Message received." }, 201);
}

export function GET() {
  return NextResponse.json({ ok: false, error: "Method not allowed" }, { status: 405 });
}
