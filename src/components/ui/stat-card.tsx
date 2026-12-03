import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

const tones = {
  default: "bg-primary/10 text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  violet: "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
  navy: "bg-navy text-white dark:bg-white dark:text-navy",
} as const;

export function StatCard({
  title,
  value,
  icon: Icon,
  hint,
  trend,
  className,
  tone = "default",
}: {
  title: string;
  value: ReactNode;
  icon: LucideIcon;
  hint?: ReactNode;
  trend?: { value: number; label?: string; direction?: "up" | "down" | "neutral" };
  className?: string;
  tone?: keyof typeof tones;
}) {
  const direction = trend?.direction ?? (trend ? (trend.value >= 0 ? "up" : "down") : undefined);
  return (
    <Card className={cn("gap-0 py-4", className)}>
      <div className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0">
          <p className="text-muted-foreground text-[13px] font-medium">{title}</p>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular">{value}</div>
        </div>
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon className="size-5" />
        </div>
      </div>
      {(hint || trend) && (
        <div className="text-muted-foreground mt-3 flex items-center gap-1.5 px-5 text-xs">
          {trend && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium",
                direction === "up" && "bg-success-soft text-success",
                direction === "down" && "bg-destructive/10 text-destructive",
                direction === "neutral" && "bg-muted text-muted-foreground"
              )}
            >
              {direction === "up" ? (
                <TrendingUp className="size-3" />
              ) : direction === "down" ? (
                <TrendingDown className="size-3" />
              ) : null}
              {Math.abs(trend.value)}%
            </span>
          )}
          {hint && <span>{hint}</span>}
        </div>
      )}
    </Card>
  );
}
