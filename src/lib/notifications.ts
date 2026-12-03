import { getDb, schema } from "@/lib/db";

export type NotificationInput = {
  type:
    | "new_match"
    | "job_alert"
    | "saved_job_update"
    | "application_reminder"
    | "interview_reminder"
    | "resume_analyzed"
    | "profile_suggestion"
    | "roadmap_milestone"
    | "announcement"
    | "application_status"
    | "security";
  title: string;
  body?: string | null;
  link?: string | null;
};

export async function notify(userId: string, input: NotificationInput) {
  const db = await getDb();
  await db.insert(schema.notifications).values({
    userId,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
    link: input.link ?? null,
  });
}

export async function notifyMany(userIds: string[], input: NotificationInput) {
  if (userIds.length === 0) return;
  const db = await getDb();
  await db.insert(schema.notifications).values(
    userIds.map((userId) => ({
      userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
    }))
  );
}

export const NOTIFICATION_ICONS: Record<NotificationInput["type"], string> = {
  new_match: "Sparkles",
  job_alert: "Bell",
  saved_job_update: "Bookmark",
  application_reminder: "Bell",
  interview_reminder: "Calendar",
  resume_analyzed: "FileText",
  profile_suggestion: "User",
  roadmap_milestone: "Trophy",
  announcement: "Megaphone",
  application_status: "Briefcase",
  security: "Shield",
};
