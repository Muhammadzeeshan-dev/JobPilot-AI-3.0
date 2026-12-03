import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notifyMany } from "@/lib/notifications";
import { clientIp, fail, ok, parseJson, rejectCrossSite } from "@/lib/api";
import { adminUserSchema, adminSourceSchema, adminSkillSchema, announcementSchema, adminJobSchema, adminCompanySchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { resolveSkillIds } from "@/lib/db/bootstrap";

const actionsSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("user.update"), userId: z.string().uuid(), patch: adminUserSchema }),
  z.object({ action: z.literal("job.status"), jobId: z.string().uuid(), status: z.enum(["draft", "published", "archived"]) }),
  z.object({ action: z.literal("job.feature"), jobId: z.string().uuid(), isFeatured: z.boolean() }),
  z.object({ action: z.literal("job.create"), data: adminJobSchema }),
  z.object({ action: z.literal("job.update"), jobId: z.string().uuid(), data: adminJobSchema }),
  z.object({ action: z.literal("company.create"), data: adminCompanySchema }),
  z.object({ action: z.literal("source.create"), data: adminSourceSchema }),
  z.object({ action: z.literal("source.toggle"), sourceId: z.string().uuid(), isActive: z.boolean() }),
  z.object({ action: z.literal("skill.create"), data: adminSkillSchema }),
  z.object({ action: z.literal("skill.toggle"), skillId: z.string().uuid(), field: z.enum(["isActive", "isApproved"]), value: z.boolean() }),
  z.object({ action: z.literal("report.resolve"), reportId: z.string().uuid(), status: z.enum(["open", "in_review", "resolved", "dismissed"]), resolution: z.string().max(1000).optional().default("") }),
  z.object({ action: z.literal("message.status"), messageId: z.string().uuid(), status: z.enum(["new", "read", "resolved"]) }),
  z.object({ action: z.literal("announcement.create"), data: announcementSchema }),
  z.object({ action: z.literal("setting.set"), key: z.string().min(1).max(60), value: z.unknown() }),
]);

export async function POST(req: Request) {
  const cross = rejectCrossSite(req);
  if (cross) return cross;
  const session = await requireAdmin();

  const parsed = await parseJson(req, actionsSchema);
  if (parsed.error) return parsed.error;
  const input = parsed.data;
  const db = await getDb();
  const adminId = session.user.id;
  const ip = clientIp(req);

  switch (input.action) {
    case "user.update": {
      const [target] = await db.select({ id: schema.users.id, role: schema.users.role, status: schema.users.status }).from(schema.users).where(eq(schema.users.id, input.userId)).limit(1);
      if (!target) return fail("User not found.", 404);
      if (target.id === adminId && input.patch.status === "suspended") return fail("You cannot suspend your own account.", 422);
      await db
        .update(schema.users)
        .set({
          ...(input.patch.role ? { role: input.patch.role } : {}),
          ...(input.patch.status ? { status: input.patch.status } : {}),
          ...(input.patch.status === "suspended" ? { suspendedReason: input.patch.suspendedReason ?? "Suspended by admin" } : { suspendedReason: null }),
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, input.userId));
      if (input.patch.status === "suspended") {
        await db.update(schema.sessions).set({ expiresAt: new Date(0) }).where(eq(schema.sessions.userId, input.userId));
        await notifyMany([input.userId], { type: "security", title: "Your account was suspended", body: "Contact support if you believe this is a mistake.", link: "/contact" });
      }
      await audit({ actorId: adminId, action: "user.update", entityType: "user", entityId: input.userId, metadata: input.patch, ip });
      return ok({ updated: true });
    }

    case "job.status": {
      await db.update(schema.jobs).set({ status: input.status, updatedAt: new Date() }).where(eq(schema.jobs.id, input.jobId));
      await audit({ actorId: adminId, action: "job.status", entityType: "job", entityId: input.jobId, metadata: { status: input.status }, ip });
      return ok({ updated: true });
    }
    case "job.feature": {
      await db.update(schema.jobs).set({ isFeatured: input.isFeatured, updatedAt: new Date() }).where(eq(schema.jobs.id, input.jobId));
      await audit({ actorId: adminId, action: "job.feature", entityType: "job", entityId: input.jobId, metadata: { isFeatured: input.isFeatured }, ip });
      return ok({ updated: true });
    }

    case "job.create":
    case "job.update": {
      const data = input.data;
      const jobId = input.action === "job.update" ? input.jobId : null;
      const values = {
        companyId: data.companyId,
        sourceId: data.sourceId ?? null,
        title: data.title,
        slug: "",
        category: data.category,
        description: data.description,
        responsibilities: data.responsibilities,
        requiredSkills: data.requiredSkills,
        preferredSkills: data.preferredSkills,
        experienceMinYears: data.experienceMinYears,
        experienceMaxYears: data.experienceMaxYears ?? null,
        educationLevel: data.educationLevel,
        educationField: data.educationField || null,
        employmentType: data.employmentType,
        workplace: data.workplace,
        locationCity: data.locationCity || null,
        locationCountry: data.locationCountry,
        salaryMin: data.salaryMin ?? null,
        salaryMax: data.salaryMax ?? null,
        salaryCurrency: data.salaryCurrency,
        salaryPeriod: data.salaryPeriod,
        deadline: data.deadline ?? null,
        applyUrl: data.applyUrl || null,
        sourceUrl: data.sourceUrl || null,
        applicationEmail: data.applicationEmail || null,
        status: data.status,
        isFeatured: data.isFeatured,
        pakEligibility: data.pakEligibility,
        pakEvidence: data.pakEvidence || null,
        remoteRegions: data.remoteRegions,
        workAuthRestriction: data.workAuthRestriction || null,
        visaSponsorship: data.visaSponsorship,
        lastCheckedAt: new Date(),
        updatedAt: new Date(),
        createdBy: adminId,
      };

      let id: string;
      if (jobId) {
        const [existing] = await db.select({ slug: schema.jobs.slug }).from(schema.jobs).where(eq(schema.jobs.id, jobId)).limit(1);
        if (!existing) return fail("Job not found.", 404);
        await db.update(schema.jobs).set(values).where(eq(schema.jobs.id, jobId));
        id = jobId;
        await audit({ actorId: adminId, action: "job.update", entityType: "job", entityId: jobId, metadata: { title: data.title }, ip });
      } else {
        const base = slugify(`${data.title}-${data.category}`);
        const [{ count: existing }] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(schema.jobs)
          .where(eq(schema.jobs.slug, base));
        const slug = existing > 0 ? `${base}-${Math.random().toString(36).slice(2, 6)}` : base;
        const [row] = await db.insert(schema.jobs).values({ ...values, slug }).returning({ id: schema.jobs.id });
        id = row.id;
        await audit({ actorId: adminId, action: "job.create", entityType: "job", entityId: id, metadata: { title: data.title }, ip });
      }

      // Sync job_skills rows
      const allNames = [...data.requiredSkills, ...data.preferredSkills];
      const ids = await resolveSkillIds(db, allNames);
      await db.delete(schema.jobSkills).where(eq(schema.jobSkills.jobId, id));
      const rows = [
        ...data.requiredSkills.map((n) => ({ jobId: id, skillId: ids.get(n)!, importance: "required" as const })),
        ...data.preferredSkills.map((n) => ({ jobId: id, skillId: ids.get(n)!, importance: "preferred" as const })),
      ].filter((r) => r.skillId);
      const seen = new Set<string>();
      const unique = rows.filter((r) => {
        const k = `${r.jobId}:${r.skillId}:${r.importance}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (unique.length) await db.insert(schema.jobSkills).values(unique);
      return ok({ id }, input.action === "job.create" ? 201 : 200);
    }

    case "company.create": {
      const [row] = await db
        .insert(schema.companies)
        .values({ name: input.data.name, slug: slugify(input.data.name) + "-" + Math.random().toString(36).slice(2, 6), industry: input.data.industry || null, location: input.data.location || null, description: input.data.description || null, website: input.data.website ?? null, logoUrl: input.data.logoUrl ?? null })
        .returning({ id: schema.companies.id });
      await audit({ actorId: adminId, action: "company.create", entityType: "company", entityId: row.id, metadata: { name: input.data.name }, ip });
      return ok({ id: row.id }, 201);
    }

    case "source.create": {
      const [row] = await db
        .insert(schema.jobSources)
        .values({ name: input.data.name, type: input.data.type, url: input.data.url ?? null, description: input.data.description || null, isActive: input.data.isActive })
        .returning({ id: schema.jobSources.id });
      await audit({ actorId: adminId, action: "source.create", entityType: "source", entityId: row.id, metadata: { name: input.data.name }, ip });
      return ok({ id: row.id }, 201);
    }
    case "source.toggle": {
      await db.update(schema.jobSources).set({ isActive: input.isActive }).where(eq(schema.jobSources.id, input.sourceId));
      await audit({ actorId: adminId, action: "source.toggle", entityType: "source", entityId: input.sourceId, metadata: { isActive: input.isActive }, ip });
      return ok({ updated: true });
    }

    case "skill.create": {
      const [row] = await db
        .insert(schema.skills)
        .values({ name: input.data.name, category: input.data.category, aliases: input.data.aliases, isActive: input.data.isActive, isApproved: input.data.isApproved })
        .onConflictDoNothing()
        .returning({ id: schema.skills.id });
      await audit({ actorId: adminId, action: "skill.create", entityType: "skill", entityId: row?.id ?? null, metadata: { name: input.data.name }, ip });
      return ok({ id: row?.id ?? null }, 201);
    }
    case "skill.toggle": {
      await db.update(schema.skills).set(input.field === "isActive" ? { isActive: input.value } : { isApproved: input.value }).where(eq(schema.skills.id, input.skillId));
      await audit({ actorId: adminId, action: "skill.toggle", entityType: "skill", entityId: input.skillId, metadata: { [input.field]: input.value }, ip });
      return ok({ updated: true });
    }

    case "report.resolve": {
      await db.update(schema.reports).set({ status: input.status, resolution: input.resolution || null }).where(eq(schema.reports.id, input.reportId));
      await audit({ actorId: adminId, action: "report.resolve", entityType: "report", entityId: input.reportId, metadata: { status: input.status }, ip });
      return ok({ updated: true });
    }
    case "message.status": {
      await db.update(schema.contactMessages).set({ status: input.status }).where(eq(schema.contactMessages.id, input.messageId));
      await audit({ actorId: adminId, action: "message.status", entityType: "message", entityId: input.messageId, metadata: { status: input.status }, ip });
      return ok({ updated: true });
    }

    case "announcement.create": {
      const [row] = await db
        .insert(schema.announcements)
        .values({ title: input.data.title, body: input.data.body, link: input.data.link ?? null, createdBy: adminId })
        .returning({ id: schema.announcements.id });
      if (input.data.notifyUsers) {
        const users = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "candidate"));
        await notifyMany(users.map((u) => u.id), {
          type: "announcement",
          title: input.data.title,
          body: input.data.body.slice(0, 200),
          link: input.data.link ?? "/notifications",
        });
      }
      await audit({ actorId: adminId, action: "announcement.create", entityType: "announcement", entityId: row.id, metadata: { title: input.data.title, notified: input.data.notifyUsers }, ip });
      return ok({ id: row.id }, 201);
    }

    case "setting.set": {
      await db
        .insert(schema.platformSettings)
        .values({ key: input.key, value: input.value })
        .onConflictDoUpdate({ target: schema.platformSettings.key, set: { value: input.value, updatedAt: new Date() } });
      await audit({ actorId: adminId, action: "setting.set", entityType: "setting", entityId: input.key, metadata: { value: input.value }, ip });
      return ok({ updated: true });
    }
  }
}
