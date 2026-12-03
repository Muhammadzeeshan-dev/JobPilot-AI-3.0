"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Briefcase, CalendarDays, Circle, ExternalLink, KanbanSquare, List, Plus, Trash } from "lucide-react";
import { toast } from "sonner";
import { apiDelete, apiPatch, apiPost, ApiClientError } from "@/lib/client-api";
import { APPLICATION_STATUSES, applicationStatusLabel } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectOption } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatDateTime, timeAgo } from "@/lib/utils";

export type AppRow = {
  id: string;
  jobId: string | null;
  jobSlug?: string | null;
  companyName: string;
  jobTitle: string;
  jobUrl: string | null;
  status: string;
  source: string | null;
  appliedAt: string | null;
  interviewAt: string | null;
  followUpAt: string | null;
  notes: string | null;
  updatedAt: string;
  events: { id: string; fromStatus: string | null; toStatus: string; note: string | null; createdAt: string }[];
};

function StatusDot({ status }: { status: string }) {
  const meta = APPLICATION_STATUSES.find((s) => s.value === status);
  return <Circle className="size-2.5 fill-current" style={{ color: meta?.color }} />;
}

function StatusMenu({ app, onStatus }: { app: AppRow; onStatus: (id: string, status: string) => void }) {
  const meta = APPLICATION_STATUSES.find((s) => s.value === app.status);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-accent cursor-pointer">
          <StatusDot status={app.status} /> {meta?.label}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {APPLICATION_STATUSES.map((s) => (
          <DropdownMenuItem key={s.value} onClick={() => onStatus(app.id, s.value)} className={s.value === app.status ? "bg-accent" : ""}>
            <StatusDot status={s.value} /> {s.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DetailsDialog({ app, trigger }: { app: AppRow; trigger: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{app.jobTitle}</DialogTitle>
          <DialogDescription>{app.companyName}{app.jobUrl && <> · <a href={app.jobUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">posting <ExternalLink className="inline size-3" /></a></>}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-muted-foreground text-xs">Status</p><p className="font-medium">{applicationStatusLabel(app.status)}</p></div>
            <div><p className="text-muted-foreground text-xs">Source</p><p className="font-medium capitalize">{app.source ?? "manual"}</p></div>
            <div><p className="text-muted-foreground text-xs">Applied</p><p className="font-medium">{app.appliedAt ? formatDate(app.appliedAt) : "—"}</p></div>
            <div><p className="text-muted-foreground text-xs">Interview</p><p className="font-medium">{app.interviewAt ? formatDateTime(app.interviewAt) : "—"}</p></div>
            <div><p className="text-muted-foreground text-xs">Follow-up</p><p className="font-medium">{app.followUpAt ? formatDate(app.followUpAt) : "—"}</p></div>
            <div><p className="text-muted-foreground text-xs">Last update</p><p className="font-medium">{timeAgo(app.updatedAt)}</p></div>
          </div>
          {app.notes && (
            <div><p className="text-muted-foreground text-xs">Notes</p><p className="mt-1 whitespace-pre-wrap rounded-md bg-muted p-3">{app.notes}</p></div>
          )}
          <div>
            <p className="text-muted-foreground text-xs">Status history</p>
            <div className="mt-2 space-y-2">
              {app.events.map((e) => (
                <div key={e.id} className="flex items-start gap-2.5">
                  <StatusDot status={e.toStatus} />
                  <div>
                    <p className="text-[13px]">
                      {e.fromStatus ? `${applicationStatusLabel(e.fromStatus)} → ` : ""}
                      <strong>{applicationStatusLabel(e.toStatus)}</strong>
                    </p>
                    <p className="text-muted-foreground text-xs">{formatDateTime(e.createdAt)}{e.note ? ` · ${e.note}` : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddApplicationDialog({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ companyName: "", jobTitle: "", jobUrl: "", status: "planned", appliedAt: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    if (form.companyName.trim().length < 2 || form.jobTitle.trim().length < 2) {
      toast.error("Company and job title are required.");
      return;
    }
    setBusy(true);
    try {
      await apiPost("/api/applications", {
        companyName: form.companyName.trim(),
        jobTitle: form.jobTitle.trim(),
        jobUrl: form.jobUrl.trim() || undefined,
        status: form.status,
        appliedAt: form.appliedAt ? new Date(form.appliedAt).toISOString() : undefined,
        notes: form.notes.trim(),
        source: "manual",
      });
      toast.success("Application logged.");
      setOpen(false);
      setForm({ companyName: "", jobTitle: "", jobUrl: "", status: "planned", appliedAt: "", notes: "" });
      onAdded();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="size-4" /> Log application</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log an application</DialogTitle>
          <DialogDescription>Track applications you submitted on external sites too.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Company *</Label><Input className="mt-1.5" value={form.companyName} onChange={(e) => set("companyName", e.target.value)} placeholder="Company name" /></div>
            <div><Label>Job title *</Label><Input className="mt-1.5" value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} placeholder="Role" /></div>
          </div>
          <div><Label>Job URL</Label><Input className="mt-1.5" value={form.jobUrl} onChange={(e) => set("jobUrl", e.target.value)} placeholder="https://…" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Status</Label>
              <Select className="mt-1.5" value={form.status} onChange={(e) => set("status", e.target.value)}>
                {APPLICATION_STATUSES.map((s) => <SelectOption key={s.value} value={s.value}>{s.label}</SelectOption>)}
              </Select>
            </div>
            <div><Label>Applied on</Label><Input type="date" className="mt-1.5" value={form.appliedAt} onChange={(e) => set("appliedAt", e.target.value)} /></div>
          </div>
          <div><Label>Notes</Label><Textarea className="mt-1.5" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Contact person, referral, next steps…" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? "Saving…" : "Save application"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ApplicationsBoard({ rows }: { rows: AppRow[] }) {
  const router = useRouter();
  const [view, setView] = useState<"table" | "kanban">("table");

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiPatch("/api/applications", { id, status }),
    onSuccess: () => { toast.success("Status updated"); router.refresh(); },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : "Update failed"),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete("/api/applications" + `?id=${id}`).catch(() => fetch("/api/applications?id=" + id, { method: "DELETE" })),
    onSuccess: () => { toast.success("Application deleted"); router.refresh(); },
  });

  async function handleDelete(id: string) {
    try {
      await fetch(`/api/applications?id=${id}`, { method: "DELETE" });
      toast.success("Application deleted");
      router.refresh();
    } catch {
      toast.error("Delete failed");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as "table" | "kanban")}>
          <TabsList>
            <TabsTrigger value="table"><List className="size-4" /> Table</TabsTrigger>
            <TabsTrigger value="kanban"><KanbanSquare className="size-4" /> Kanban</TabsTrigger>
          </TabsList>
        </Tabs>
        <AddApplicationDialog onAdded={() => router.refresh()} />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-14 text-center">
          <Briefcase className="text-muted-foreground mx-auto size-10" />
          <h3 className="mt-3 font-semibold">No applications yet</h3>
          <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-sm">Log an application manually, or apply to jobs from Find Jobs — tracked ones appear here automatically.</p>
        </div>
      ) : view === "table" ? (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>Interview</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((app) => (
                <TableRow key={app.id}>
                  <TableCell>
                    <DetailsDialog trigger={<button className="text-left font-medium hover:text-primary cursor-pointer">{app.jobTitle}</button>} app={app} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{app.companyName}</TableCell>
                  <TableCell><StatusMenu app={app} onStatus={(id, s) => statusMutation.mutate({ id, status: s })} /></TableCell>
                  <TableCell className="text-muted-foreground text-[13px]">{app.appliedAt ? formatDate(app.appliedAt) : "—"}</TableCell>
                  <TableCell className="text-[13px]">{app.interviewAt ? <span className="inline-flex items-center gap-1 text-warning"><CalendarDays className="size-3.5" />{formatDate(app.interviewAt)}</span> : "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {app.jobSlug && (
                        <Button asChild variant="ghost" size="icon-sm" title="View job">
                          <a href={`/jobs/${app.jobSlug}`}><ExternalLink className="size-4" /></a>
                        </Button>
                      )}
                      <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(app.id)} title="Delete">
                        <Trash className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {APPLICATION_STATUSES.map((col) => {
            const items = rows.filter((r) => r.status === col.value);
            return (
              <div key={col.value} className="rounded-xl border bg-muted/40 p-2">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="flex items-center gap-1.5 text-xs font-semibold"><StatusDot status={col.value} /> {col.label}</p>
                  <Badge variant="muted" className="text-[10px]">{items.length}</Badge>
                </div>
                <div className="space-y-2">
                  {items.map((app) => (
                    <div key={app.id} className="rounded-lg border bg-card p-2.5 shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
                      <DetailsDialog trigger={<button className="block w-full text-left text-[13px] font-medium leading-snug hover:text-primary cursor-pointer">{app.jobTitle}</button>} app={app} />
                      <p className="text-muted-foreground mt-0.5 truncate text-xs">{app.companyName}</p>
                      <div className="mt-2">
                        <StatusMenu app={app} onStatus={(id, s) => statusMutation.mutate({ id, status: s })} />
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && <p className="text-muted-foreground px-1 py-2 text-[11px]">Empty</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
