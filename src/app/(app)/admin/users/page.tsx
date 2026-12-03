import { desc, ilike, or } from "drizzle-orm";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { AdminActionButton } from "@/components/admin/admin-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Admin · Users" };
type Params = Promise<{ q?: string }>;

export default async function AdminUsersPage({ searchParams }: { searchParams: Params }) {
  const admin = await requireAdmin();
  const { q = "" } = await searchParams;
  const db = await getDb();
  const users = await db.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role, status: schema.users.status, emailVerified: schema.users.emailVerifiedAt, createdAt: schema.users.createdAt })
    .from(schema.users)
    .where(q ? or(ilike(schema.users.name, `%${q}%`), ilike(schema.users.email, `%${q}%`)) : undefined)
    .orderBy(desc(schema.users.createdAt)).limit(100);
  return <div className="space-y-6"><PageHeader title="User management" description={`Showing up to 100 accounts · ${users.length} in this result.`} />
    <form className="flex max-w-xl gap-2"><Input name="q" defaultValue={q} placeholder="Search name or email" /><Button variant="outline">Search</Button></form>
    <Card><CardHeader><CardTitle>Accounts</CardTitle><CardDescription>Suspending an account immediately expires its active sessions.</CardDescription></CardHeader><CardContent className="divide-y">{users.map((user) => <div key={user.id} className="flex flex-wrap items-center justify-between gap-4 py-3"><div className="min-w-0"><p className="truncate font-medium">{user.name} <span className="text-muted-foreground text-xs">· {user.role}</span></p><p className="text-muted-foreground truncate text-sm">{user.email} · {user.emailVerified ? "verified" : "unverified"} · joined {user.createdAt.toLocaleDateString()}</p></div><div className="flex items-center gap-3"><span className={`text-xs font-semibold ${user.status === "active" ? "text-success" : "text-destructive"}`}>{user.status}</span>{user.id !== admin.user.id && <AdminActionButton action="user.update" payload={{ userId: user.id, patch: { status: user.status === "active" ? "suspended" : "active", ...(user.status === "active" ? { suspendedReason: "Suspended from the admin console" } : {}) } }} label={user.status === "active" ? "Suspend" : "Reactivate"} variant={user.status === "active" ? "destructive" : "outline"} confirmText={`${user.status === "active" ? "Suspend" : "Reactivate"} ${user.name}?`} />}</div></div>)}</CardContent></Card>
  </div>;
}
