import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { AdminActionButton } from "@/components/admin/admin-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin · Contact messages" };

export default async function AdminMessagesPage() {
  await requireAdmin();
  const db = await getDb();
  const messages = await db.select().from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(100);
  return <div className="space-y-6"><PageHeader title="Contact messages" description="Messages submitted through the public contact form." /><Card><CardHeader><CardTitle>Inbox</CardTitle><CardDescription>Update the queue status after the team has handled each message.</CardDescription></CardHeader><CardContent className="divide-y">{messages.length ? messages.map((message) => <div key={message.id} className="space-y-3 py-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="font-medium">{message.subject}</p><p className="text-muted-foreground text-xs">{message.name} · {message.email} · {message.createdAt.toLocaleString()}</p></div><Badge variant={message.status === "new" ? "warning" : message.status === "resolved" ? "success" : "muted"}>{message.status}</Badge></div><p className="whitespace-pre-wrap text-sm">{message.message}</p><div className="flex gap-2">{(["read", "resolved"] as const).map((status) => <AdminActionButton key={status} action="message.status" payload={{ messageId: message.id, status }} label={`Mark ${status}`} variant="outline" />)}</div></div>) : <p className="text-muted-foreground py-8 text-center text-sm">No contact messages yet.</p>}</CardContent></Card></div>;
}
