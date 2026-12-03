"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Briefcase, Calendar, FileText, Megaphone, Shield, Sparkles, Trophy, UserRound, Bookmark } from "lucide-react";
import { apiGet, apiPost } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { cn, timeAgo } from "@/lib/utils";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

const ICONS: Record<string, typeof Bell> = {
  new_match: Sparkles,
  saved_job_update: Bookmark,
  application_reminder: Bell,
  interview_reminder: Calendar,
  resume_analyzed: FileText,
  profile_suggestion: UserRound,
  roadmap_milestone: Trophy,
  announcement: Megaphone,
  application_status: Briefcase,
  security: Shield,
};

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiGet<{ items: Notification[]; unread: number }>("/api/notifications"),
    refetchInterval: 60_000,
  });

  const markAll = useMutation({
    mutationFn: () => apiPost("/api/notifications/read", { all: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markOne = useMutation({
    mutationFn: (id: string) => apiPost("/api/notifications/read", { ids: [id] }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unread = data?.unread ?? 0;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-9 items-center justify-center rounded-md hover:bg-accent cursor-pointer"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
      >
        <Bell className="size-[1.15rem]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 top-11 z-50 w-80 rounded-xl border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              {unread > 0 && (
                <Button variant="link" size="sm" className="h-auto p-0" onClick={() => markAll.mutate()}>
                  Mark all read
                </Button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {(data?.items ?? []).length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
              )}
              {(data?.items ?? []).slice(0, 12).map((n) => {
                const Icon = ICONS[n.type] ?? Bell;
                const inner = (
                  <div className={cn("flex gap-3 px-4 py-3 hover:bg-accent/60", !n.readAt && "bg-accent/30")}>
                    <div className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", !n.readAt ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className={cn("text-sm leading-snug", !n.readAt && "font-medium")}>{n.title}</p>
                      {n.body && <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">{n.body}</p>}
                      <p className="text-muted-foreground mt-1 text-[11px]">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                );
                return n.link ? (
                  <Link key={n.id} href={n.link} onClick={() => { if (!n.readAt) markOne.mutate(n.id); setOpen(false); }} className="block border-b last:border-b-0">
                    {inner}
                  </Link>
                ) : (
                  <div key={n.id} onClick={() => !n.readAt && markOne.mutate(n.id)} className="cursor-pointer border-b last:border-b-0">
                    {inner}
                  </div>
                );
              })}
            </div>
            <div className="border-t px-4 py-2.5 text-center">
              <Link href="/notifications" className="text-xs font-medium text-primary hover:underline" onClick={() => setOpen(false)}>
                View all notifications
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
