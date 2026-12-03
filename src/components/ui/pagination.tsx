import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function pageList(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("…");
  pages.push(totalPages);
  return pages;
}

export function buildPageHref(basePath: string, params: Record<string, string | number | undefined | null>, page: number) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "" && k !== "page") sp.set(k, String(v));
  }
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function PaginationLink({
  href,
  active,
  disabled,
  children,
  label,
}: {
  href?: string;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  label?: string;
}) {
  if (disabled || !href) {
    return (
      <span
        aria-disabled="true"
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-md text-sm",
          active ? "bg-primary text-primary-foreground" : "text-muted-foreground opacity-50"
        )}
      >
        {children}
      </span>
    );
  }
  return (
    <a
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-md text-sm font-medium transition-colors",
        active ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground hover:bg-accent hover:text-accent-foreground"
      )}
    >
      {children}
    </a>
  );
}

export function Pagination({
  page,
  totalPages,
  buildHref,
  className,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-center gap-1", className)}>
      <PaginationLink href={page > 1 ? buildHref(page - 1) : undefined} disabled={page <= 1} label="Previous page">
        <ChevronLeft className="size-4" />
      </PaginationLink>
      {pageList(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1.5 text-muted-foreground">
            …
          </span>
        ) : (
          <PaginationLink key={p} href={buildHref(p)} active={p === page} label={`Page ${p}`}>
            {p}
          </PaginationLink>
        )
      )}
      <PaginationLink href={page < totalPages ? buildHref(page + 1) : undefined} disabled={page >= totalPages} label="Next page">
        <ChevronRight className="size-4" />
      </PaginationLink>
    </nav>
  );
}
