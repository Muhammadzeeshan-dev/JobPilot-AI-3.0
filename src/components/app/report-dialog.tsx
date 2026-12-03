"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectOption } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { apiPost, ApiClientError } from "@/lib/client-api";
import { REPORT_TYPES } from "@/lib/constants";

export function ReportDialog({ jobId, loggedIn }: { jobId: string; loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("expired");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      await apiPost("/api/reports", { jobId, type, details });
      toast.success("Report submitted. Our team will review this listing.");
      setOpen(false);
      setDetails("");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Could not submit report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Flag className="size-3.5" /> Report this job
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>
            Help keep JobPilot trustworthy. Reports are reviewed by our team — {loggedIn ? "you may be notified of the outcome." : "log in first if you want updates."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>What&apos;s wrong?</Label>
            <Select value={type} onValueChange={setType} className="mt-1.5">
              {REPORT_TYPES.map((t) => (
                <SelectOption key={t.value} value={t.value}>{t.label}</SelectOption>
              ))}
            </Select>
          </div>
          <div>
            <Label>Details</Label>
            <Textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className="mt-1.5" placeholder="Explain what you noticed (required)" />
            {details.length > 0 && details.trim().length < 5 && <p className="text-destructive mt-1 text-xs">Please write at least a few words.</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy || details.trim().length < 5}>
            {busy && <Spinner className="size-4" />} Submit report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
