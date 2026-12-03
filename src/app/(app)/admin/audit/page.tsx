import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin · Audit log" };

export default async function AdminAuditPage() {
  await requireAdmin();
  const db = await getDb();
  const entries = await db.select({ id: schema.auditLogs.id, action: schema.auditLogs.action, entityType: schema.auditLogs.entityType, entityId: schema.auditLogs.entityId, metadata: schema.auditLogs.metadata, ip: schema.auditLogs.ip, createdAt: schema.auditLogs.createdAt, actorEmail: schema.users.email })
    .from(schema.auditLogs).leftJoin(schema.users, eq(schema.auditLogs.actorId, schema.users.id)).orderBy(desc(schema.auditLogs.createdAt)).limit(200);
  return <div className="space-y-6"><PageHeader title="Administrative audit log" description="Recent privileged changes with actor, target and time." /><Card><CardHeader><CardTitle>Recent activity</CardTitle><CardDescription>Most recent 200 entries.</CardDescription></CardHeader><CardContent className="divide-y">{entries.length ? entries.map((entry) => <div key={entry.id} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto]"><div><p className="font-medium">{entry.action} · {entry.entityType}</p><p className="text-muted-foreground text-xs">{entry.actorEmail ?? "System or removed account"} · {entry.entityId ?? "No entity id"}</p>{entry.metadata && <pre className="text-muted-foreground mt-1 overflow-x-auto text-xs">{JSON.stringify(entry.metadata)}</pre>}</div><time className="text-muted-foreground text-xs">{entry.createdAt.toLocaleString()}</time></div>) : <p className="text-muted-foreground py-8 text-center text-sm">No audit entries recorded yet.</p>}</CardContent></Card></div>;
}
