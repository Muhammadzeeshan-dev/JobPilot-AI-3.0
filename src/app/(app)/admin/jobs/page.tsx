import { desc, eq, ilike, or } from "drizzle-orm";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { AdminActionButton } from "@/components/admin/admin-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Admin · Jobs" };
type Params = Promise<{ q?: string }>;

export default async function AdminJobsPage({ searchParams }: { searchParams: Params }) {
  await requireAdmin();
  const { q = "" } = await searchParams;
  const db = await getDb();
  const jobs = await db.select({ id: schema.jobs.id, title: schema.jobs.title, slug: schema.jobs.slug, category: schema.jobs.category, status: schema.jobs.status, featured: schema.jobs.isFeatured, updatedAt: schema.jobs.updatedAt, companyName: schema.companies.name })
    .from(schema.jobs).innerJoin(schema.companies, eq(schema.jobs.companyId, schema.companies.id))
    .where(q ? or(ilike(schema.jobs.title, `%${q}%`), ilike(schema.companies.name, `%${q}%`)) : undefined)
    .orderBy(desc(schema.jobs.updatedAt)).limit(100);
  return <div className="space-y-6"><PageHeader title="Job management" description={`Review and maintain catalog entries · ${jobs.length} in this result.`} />
    <form className="flex max-w-xl gap-2"><Input name="q" defaultValue={q} placeholder="Search role or company" /><Button variant="outline">Search</Button></form>
    <Card><CardHeader><CardTitle>Catalog listings</CardTitle><CardDescription>Use archive to remove a listing from public search without deleting its history.</CardDescription></CardHeader><CardContent className="divide-y">{jobs.map((job) => <div key={job.id} className="flex flex-wrap items-center justify-between gap-4 py-3"><div className="min-w-0"><p className="truncate font-medium">{job.title} <span className="text-muted-foreground">· {job.companyName}</span></p><p className="text-muted-foreground truncate text-xs">{job.category} · /jobs/{job.slug}</p></div><div className="flex flex-wrap items-center gap-2"><Badge variant={job.status === "published" ? "success" : job.status === "draft" ? "muted" : "warning"}>{job.status}</Badge><AdminActionButton action="job.feature" payload={{ jobId: job.id, isFeatured: !job.featured }} label={job.featured ? "Unfeature" : "Feature"} variant="outline" /><AdminActionButton action="job.status" payload={{ jobId: job.id, status: job.status === "published" ? "archived" : "published" }} label={job.status === "published" ? "Archive" : "Publish"} variant={job.status === "published" ? "destructive" : "secondary"} confirmText={`${job.status === "published" ? "Archive" : "Publish"} this listing?`} /></div></div>)}</CardContent></Card>
  </div>;
}
