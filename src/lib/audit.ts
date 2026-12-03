import { getDb, schema } from "@/lib/db";

export type AuditInput = {
  actorId: string | null;
  action: string; // e.g. "user.suspend", "job.publish", "setting.update"
  entityType: string; // e.g. "user", "job", "setting"
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

/** Every administrative mutation must call this. Entries are append-only from the app's perspective. */
export async function audit(input: AuditInput) {
  const db = await getDb();
  await db.insert(schema.auditLogs).values({
    actorId: input.actorId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    metadata: input.metadata ?? null,
    ip: input.ip ?? null,
  });
}
