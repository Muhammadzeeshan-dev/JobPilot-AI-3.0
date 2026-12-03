"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CalendarDays, CircleCheck, Plus, Trash, X } from "lucide-react";
import { toast } from "sonner";
import { apiPatch, apiPost, ApiClientError } from "@/lib/client-api";
import { INTERVIEW_TYPES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectOption } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatDistanceToNowStrict } from "date-fns";
import { cn, formatDateTime } from "@/lib/utils";

type Interview = {
  id: string;
  jobTitle: string;
  companyName: string;
  scheduledAt: string;
  type: string | null;
  locationOrLink: string | null;
  contactPerson: string | null;
  notes: string | null;
  status: string;
};

function toLocalInputValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function AddInterviewDialog({ applications, onAdded }: { applications: { id: string; jobTitle: string; companyName: string }[]; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    applicationId: "", jobTitle: "", companyName: "", scheduledAt: "", type: "video", locationOrLink: "", contactPerson: "", notes: "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function pickApplication(id: string) {
    set("applicationId", id);
    const app = applications.find((a) => a.id === id);
    if (app) {
      setForm((f) => ({ ...f, applicationId: id, jobTitle: app.jobTitle, companyName: app.companyName }));
    }
  }

  async function submit() {
    if (!form.jobTitle.trim() || !form.companyName.trim() || !form.scheduledAt) {
      toast.error("Job title, company and date/time are required.");
      return;
    }
    setBusy(true);
    try {
      await apiPost("/api/interviews", {
        applicationId: form.applicationId || undefined,
        jobTitle: form.jobTitle.trim(),
        companyName: form.companyName.trim(),
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        type: form.type,
        locationOrLink: form.locationOrLink.trim(),
        contactPerson: form.contactPerson.trim(),
        notes: form.notes.trim(),
      });
      toast.success("Interview scheduled.");
      setOpen(false);
      setForm({ applicationId: "", jobTitle: "", companyName: "", scheduledAt: "", type: "video", locationOrLink: "", contactPerson: "", notes: "" });
      onAdded();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Could not schedule.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="size-4" /> Schedule interview</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule an interview</DialogTitle>
          <DialogDescription>Link it to an application to move it to the Interview stage automatically.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {applications.length > 0 && (
            <div>
              <Label>Link to application</Label>
              <Select className="mt-1.5" value={form.applicationId} onChange={(e) => pickApplication(e.target.value)}>
                <SelectOption value="">Not linked / standalone</SelectOption>
                {applications.map((a) => <SelectOption key={a.id} value={a.id}>{a.jobTitle} — {a.companyName}</SelectOption>)}
              </Select>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Job title *</Label><Input className="mt-1.5" value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} /></div>
            <div><Label>Company *</Label><Input className="mt-1.5" value={form.companyName} onChange={(e) => set("companyName", e.target.value)} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Date & time *</Label><Input type="datetime-local" className="mt-1.5" value={form.scheduledAt} onChange={(e) => set("scheduledAt", e.target.value)} /></div>
            <div>
              <Label>Type</Label>
              <Select className="mt-1.5" value={form.type} onChange={(e) => set("type", e.target.value)}>
                {INTERVIEW_TYPES.map((t) => <SelectOption key={t.value} value={t.value}>{t.label}</SelectOption>)}
              </Select>
            </div>
          </div>
          <div><Label>Location or meeting link</Label><Input className="mt-1.5" value={form.locationOrLink} onChange={(e) => set("locationOrLink", e.target.value)} placeholder="Zoom / office address" /></div>
          <div><Label>Contact person</Label><Input className="mt-1.5" value={form.contactPerson} onChange={(e) => set("contactPerson", e.target.value)} placeholder="HR / interviewer name" /></div>
          <div><Label>Prep notes</Label><Textarea className="mt-1.5" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Topics to revise, questions to ask…" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? "Saving…" : "Schedule"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InterviewCard({ iv, onChanged }: { iv: Interview; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const upcoming = new Date(iv.scheduledAt).getTime() > Date.now() && iv.status === "scheduled";
  const typeLabel = INTERVIEW_TYPES.find((t) => t.value === iv.type)?.label ?? iv.type;

  async function setStatus(status: string) {
    setBusy(true);
    try {
      await apiPatch("/api/interviews", { id: iv.id, status });
      toast.success(status === "completed" ? "Marked completed" : status === "cancelled" ? "Interview cancelled" : "Re-scheduled");
      onChanged();
    } catch {
      toast.error("Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await fetch(`/api/interviews?id=${iv.id}`, { method: "DELETE" });
      toast.success("Interview removed");
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className={cn(iv.status === "cancelled" && "opacity-60", upcoming && "border-warning/50")}>
      <CardContent className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">{iv.jobTitle}</p>
            <p className="text-muted-foreground text-sm">{iv.companyName}</p>
          </div>
          <Badge variant={iv.status === "completed" ? "success" : iv.status === "cancelled" ? "muted" : upcoming ? "warning" : "secondary"}>
            {iv.status}
          </Badge>
        </div>
        <div className="text-sm">
          <p className="flex items-center gap-1.5 font-medium">
            <CalendarDays className="text-warning size-4" /> {formatDateTime(iv.scheduledAt)}
            {iv.status === "scheduled" && (
              <span className="text-muted-foreground font-normal">
                ({formatDistanceToNowStrict(new Date(iv.scheduledAt), { addSuffix: true })})
              </span>
            )}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">{typeLabel}{iv.locationOrLink ? ` · ${iv.locationOrLink}` : ""}{iv.contactPerson ? ` · ${iv.contactPerson}` : ""}</p>
          {iv.notes && <p className="mt-2 whitespace-pre-wrap rounded-md bg-muted p-2.5 text-xs">{iv.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {iv.status === "scheduled" && (
            <>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus("completed")}><Check className="size-3.5 text-success" /> Mark completed</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setStatus("cancelled")}><X className="size-3.5" /> Cancel</Button>
            </>
          )}
          <Button size="sm" variant="ghost" className="text-muted-foreground" disabled={busy} onClick={remove}><Trash className="size-3.5" /> Delete</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function InterviewsClient({ upcoming, past, applications }: { upcoming: Interview[]; past: Interview[]; applications: { id: string; jobTitle: string; companyName: string }[] }) {
  const router = useRouter();
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <AddInterviewDialog applications={applications} onAdded={() => router.refresh()} />
      </div>
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><CalendarDays className="text-warning size-5" /> Upcoming ({upcoming.length})</h2>
        {upcoming.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">No upcoming interviews. When you reach the Interview stage, schedule them here for reminders.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{upcoming.map((iv) => <InterviewCard key={iv.id} iv={iv} onChanged={() => router.refresh()} />)}</div>
        )}
      </section>
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><CircleCheck className="text-success size-5" /> Past & cancelled ({past.length})</h2>
        {past.length === 0 ? (
          <p className="text-muted-foreground text-sm">Completed and cancelled interviews will appear here.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{past.map((iv) => <InterviewCard key={iv.id} iv={iv} onChanged={() => router.refresh()} />)}</div>
        )}
      </section>
    </div>
  );
}
