"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { apiPost, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SaveJobButton({
  jobId,
  saved,
  className,
  withLabel = false,
}: {
  jobId: string;
  saved: boolean;
  className?: string;
  withLabel?: boolean;
}) {
  const [isSaved, setIsSaved] = useState(saved);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  async function toggle() {
    setBusy(true);
    try {
      const data = await apiPost<{ saved: boolean }>("/api/saved-jobs", { jobId });
      setIsSaved(data.saved);
      toast.success(data.saved ? "Job saved" : "Removed from saved jobs");
      qc.invalidateQueries({ queryKey: ["notifications"] });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        toast.error("Log in to save jobs.");
      } else {
        toast.error("Could not update saved jobs.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (withLabel) {
    return (
      <Button variant="outline" onClick={toggle} disabled={busy} className={className}>
        {isSaved ? <BookmarkCheck className="size-4 text-primary" /> : <Bookmark className="size-4" />}
        {isSaved ? "Saved" : "Save job"}
      </Button>
    );
  }
  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-label={isSaved ? "Remove from saved jobs" : "Save job"}
      title={isSaved ? "Remove from saved jobs" : "Save job"}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md transition-colors hover:bg-accent cursor-pointer",
        isSaved && "text-primary",
        className
      )}
    >
      {isSaved ? <BookmarkCheck className="size-4 fill-current" /> : <Bookmark className="size-4" />}
    </button>
  );
}
