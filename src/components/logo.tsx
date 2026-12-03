import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <defs>
        <linearGradient id="jp-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#60A5FA" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#jp-grad)" />
      <path d="M7 16.6 25 8.5l-4.8 15-4-5.6L7 16.6Z" fill="#fff" />
      <path d="M16.2 17.9 25 8.5" stroke="#BFDBFE" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({
  className,
  dark = false,
  href = "/",
  showBadge = true,
}: {
  className?: string;
  dark?: boolean;
  href?: string;
  showBadge?: boolean;
}) {
  return (
    <a href={href} className={cn("inline-flex items-center gap-2.5", className)} aria-label="JobPilot AI home">
      <LogoMark className="size-9" />
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "text-[1.15rem] font-bold tracking-tight",
            dark ? "text-white" : "text-navy dark:text-white"
          )}
        >
          JobPilot
        </span>
        {showBadge && (
          <span className="rounded-md bg-gradient-to-r from-blue-500 to-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
            AI 3.0
          </span>
        )}
      </span>
    </a>
  );
}
