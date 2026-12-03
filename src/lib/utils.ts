import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNowStrict, format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** PKR 150000 -> "PKR 150k", PKR 1200000 -> "PKR 1.2M", USD 40000 -> "$40k" */
export function formatMoney(amount: number, currency: string = "PKR") {
  const symbol = currency === "USD" ? "$" : currency === "PKR" ? "PKR " : `${currency} `;
  const abs = Math.abs(amount);
  let body: string;
  if (abs >= 10_000_000) body = `${(abs / 10_000_000).toFixed(abs % 10_000_000 === 0 ? 0 : 1)}Cr`;
  else if (abs >= 100_000) body = `${(abs / 100_000).toFixed(abs % 100_000 === 0 ? 0 : 1)}L`;
  else if (abs >= 1_000) body = `${(abs / 1_000).toFixed(abs % 1_000 === 0 ? 0 : 1)}k`;
  else body = abs.toLocaleString("en-PK");
  return `${amount < 0 ? "-" : ""}${symbol}${body}`;
}

export function formatSalaryRange(
  min: number | null | undefined,
  max: number | null | undefined,
  currency: string = "PKR",
  period: string = "monthly"
) {
  const periodLabel = period === "monthly" ? "/mo" : period === "yearly" ? "/yr" : period === "hourly" ? "/hr" : "";
  if (min && max) return `${formatMoney(min, currency)} – ${formatMoney(max, currency)}${periodLabel}`;
  if (min) return `${formatMoney(min, currency)}+${periodLabel}`;
  if (max) return `Up to ${formatMoney(max, currency)}${periodLabel}`;
  return "Not disclosed";
}

export function timeAgo(date: Date | string | null | undefined) {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  try {
    return `${formatDistanceToNowStrict(d, { addSuffix: false })} ago`;
  } catch {
    return "";
  }
}

export function formatDate(date: Date | string | null | undefined, pattern = "d MMM yyyy") {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  try {
    return format(d, pattern);
  } catch {
    return "—";
  }
}

export function formatDateTime(date: Date | string | null | undefined) {
  return formatDate(date, "d MMM yyyy, h:mm a");
}

export function initials(name: string | null | undefined) {
  if (!name) return "JP";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function truncate(text: string, max = 160) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function pct(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

/** Strip HTML and collapse whitespace for descriptions / meta tags. */
export function toPlainText(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
