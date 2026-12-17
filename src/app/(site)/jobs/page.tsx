import { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listJobs } from "@/lib/jobs";
import { jobQuerySchema } from "@/lib/validation";
import { JOB_CATEGORIES, SORT_OPTIONS, PAKISTAN_CITIES, EXPERIENCE_LEVELS, EMPLOYMENT_TYPES, WORKPLACE_TYPES, SALARY_BUCKETS, PAK_ELIGIBILITY } from "@/lib/constants";
import { JobCard } from "@/components/app/job-card";
import { Pagination, buildPageHref } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, X, Briefcase } from "lucide-react";

export const metadata: Metadata = {
  title: "Find Jobs",
  description: "Search jobs in Pakistan with eligibility intelligence, match scores and salary data.",
};

type SearchParams = Promise<Record<string, string | undefined>>;

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  // Filter forms submit empty strings for unselected options; those fail enum
  // validation and would discard every chosen filter, so strip them first.
  const cleaned = Object.fromEntries(
    Object.entries(raw).filter(([, value]) => typeof value === "string" && value.trim() !== ""),
  );
  const parsed = jobQuerySchema.safeParse(cleaned);
  const query = parsed.success ? parsed.data : jobQuerySchema.parse({});
  const session = await getSession();
  const result = await listJobs(query, session?.user.id);
  // Keying the uncontrolled forms by the current query remounts them when the
  // URL changes (e.g. Clear all / Reset), so fields actually clear instead of
  // keeping the previous search and filter values.
  const formKey = JSON.stringify(query);

  const current = (k: string) => (raw[k] ?? "");
  const activeFilters = [
    query.q && { key: "q", label: `“${query.q}”` },
    query.city && { key: "city", label: query.city },
    query.category && { key: "category", label: JOB_CATEGORIES.find((c) => c.value === query.category)?.label ?? query.category },
    query.workplace && { key: "workplace", label: WORKPLACE_TYPES.find((w) => w.value === query.workplace)?.label },
    query.type && { key: "type", label: EMPLOYMENT_TYPES.find((t) => t.value === query.type)?.label },
    query.level && { key: "level", label: EXPERIENCE_LEVELS.find((l) => l.value === query.level)?.label },
    query.salary && { key: "salary", label: SALARY_BUCKETS.find((b) => b.value === query.salary)?.label },
    query.eligibility && { key: "eligibility", label: `Eligibility: ${PAK_ELIGIBILITY[query.eligibility].label}` },
  ].filter(Boolean) as { key: string; label: string }[];

  const selectCls = "h-9 w-full rounded-md border bg-card px-2.5 text-[13px] shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Find jobs</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {result.total} open role{result.total === 1 ? "" : "s"} · match scores {session ? "personalised for you" : "appear after you log in"}
        </p>
      </div>

      {/* Search bar */}
      <form key={formKey} action="/jobs" className="flex flex-col gap-2 rounded-xl border bg-card p-3 sm:flex-row">
        <input type="hidden" name="category" value={query.category ?? ""} />
          <input type="hidden" name="workplace" value={query.workplace ?? ""} />
          <input type="hidden" name="level" value={query.level ?? ""} />
          <input type="hidden" name="type" value={query.type ?? ""} />
          <input type="hidden" name="salary" value={query.salary ?? ""} />
          <input type="hidden" name="eligibility" value={query.eligibility ?? ""} />
          <div className="relative flex-1">
          <Search className="text-muted-foreground absolute left-3.5 top-1/2 size-4 -translate-y-1/2" />
          <input name="q" defaultValue={query.q} placeholder="Job title, skill or company…" className="h-10 w-full rounded-md border bg-background pl-10 pr-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30" aria-label="Search" />
        </div>
        <select name="city" defaultValue={query.city} className={selectCls + " sm:w-40"} aria-label="City">
          <option value="">All cities</option>
          {PAKISTAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="sort" defaultValue={query.sort} className={selectCls + " sm:w-40"} aria-label="Sort">
          {SORT_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <Button type="submit" size="lg" className="h-10">Search</Button>
      </form>

      {/* Active filters */}
      {activeFilters.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium"><SlidersHorizontal className="size-3.5" /> Filters:</span>
          {activeFilters.map((f) => (
            <Link key={f.key} href={buildPageHref("/jobs", Object.fromEntries(Object.entries(raw).filter(([k]) => k !== f.key)), 1)}>
              <Badge variant="accent" className="cursor-pointer pr-1.5">{f.label} <X className="ml-1 inline size-3" /></Badge>
            </Link>
          ))}
          <Link href="/jobs" className="text-muted-foreground text-xs underline hover:text-foreground">Clear all</Link>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Filters sidebar */}
        <aside>
          <form key={formKey} action="/jobs" className="space-y-4 rounded-xl border bg-card p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><SlidersHorizontal className="size-4" /> Filters</p>
            <input type="hidden" name="q" value={query.q} />
            <input type="hidden" name="city" value={query.city} />
            <input type="hidden" name="sort" value={query.sort} />
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Category</label>
              <select name="category" defaultValue={query.category} className={selectCls}>
                <option value="">All categories</option>
                {JOB_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Workplace</label>
              <select name="workplace" defaultValue={query.workplace ?? ""} className={selectCls}>
                <option value="">Any</option>
                {WORKPLACE_TYPES.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Experience level</label>
              <select name="level" defaultValue={query.level ?? ""} className={selectCls}>
                <option value="">Any</option>
                {EXPERIENCE_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Employment type</label>
              <select name="type" defaultValue={query.type ?? ""} className={selectCls}>
                <option value="">Any</option>
                {EMPLOYMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Monthly salary (PKR)</label>
              <select name="salary" defaultValue={query.salary ?? ""} className={selectCls}>
                <option value="">Any</option>
                {SALARY_BUCKETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Pakistan eligibility</label>
              <select name="eligibility" defaultValue={query.eligibility ?? ""} className={selectCls}>
                <option value="">Any</option>
                {Object.entries(PAK_ELIGIBILITY).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
              </select>
            </div>
            <Button type="submit" className="w-full">Apply filters</Button>
          </form>
        </aside>

        {/* Results */}
        <div>
          {result.rows.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No jobs match your filters"
              description="Try broadening your search — remove a filter or two, or search for a different skill."
              action={<Button asChild variant="outline"><Link href="/jobs">Reset search</Link></Button>}
            />
          ) : (
            <>
              <div className="space-y-4">
                {result.rows.map((r) => (
                  <JobCard key={r.job.id} job={r.job} company={r.company} match={r.match} saved={r.saved} />
                ))}
              </div>
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                className="mt-8"
                buildHref={(p) => buildPageHref("/jobs", raw as Record<string, string>, p)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
