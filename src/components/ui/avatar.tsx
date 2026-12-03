import * as React from "react";
import { cn } from "@/lib/utils";

const palette = [
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-violet-500 to-purple-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-sky-600",
];

function hashIndex(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h) % palette.length;
}

function Avatar({
  name,
  className,
  size = "md",
  square = false,
}: {
  name: string | null | undefined;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  square?: boolean;
}) {
  const text = (name ?? "JP")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "JP";
  const gradient = palette[hashIndex(name ?? "jp")];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-gradient-to-br font-semibold text-white shadow-inner",
        gradient,
        size === "sm" && "size-7 rounded-md text-[11px]",
        size === "md" && "size-9 rounded-lg text-xs",
        size === "lg" && "size-11 rounded-xl text-sm",
        size === "xl" && "size-16 rounded-2xl text-lg",
        square && "rounded-lg",
        className
      )}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}

export { Avatar };
