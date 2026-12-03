"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Check, Circle, Clock3, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

type Task = { id: string; title: string; description: string | null; skill: string | null; phase: number | null; estimatedHours: number | null; resourceName: string | null; resourceUrl: string | null; status: "todo" | "in_progress" | "done" };
type Roadmap = { id: string; targetRole: string; weeklyTargetHours: number | null; tasks: Task[]; note?: string } | null;

export function CareerRoadmap() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["career-roadmap"], queryFn: () => apiGet<Roadmap>("/api/career/roadmap") });
  const [role, setRole] = useState("Frontend Developer");
  const [hours, setHours] = useState(6);
  const generate = useMutation({
    mutationFn: () => apiPost<Roadmap>("/api/career/roadmap", { targetRole: role, weeklyTargetHours: hours }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["career-roadmap"] }); toast.success("Your learning plan is ready."); },
    onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not make a roadmap."),
  });
  const update = useMutation({ mutationFn: ({ taskId, status }: { taskId: string; status: Task["status"] }) => apiPatch("/api/career/roadmap", { taskId, status }), onSuccess: () => qc.invalidateQueries({ queryKey: ["career-roadmap"] }) });
  const done = data?.tasks.filter((task) => task.status === "done").length ?? 0;
  const percent = data?.tasks.length ? Math.round(done / data.tasks.length * 100) : 0;
  if (isLoading) return <p className="text-muted-foreground py-10 text-center">Loading your plan…</p>;

  return <div className="space-y-6">
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-5" /> Build your skill plan</CardTitle><CardDescription>We compare your saved skills with requirements in the job catalog. Tasks are suggestions; choose a pace that works for you.</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
      <label className="space-y-1.5 text-sm font-medium">Target role<Input value={role} maxLength={120} onChange={(event) => setRole(event.target.value)} placeholder="e.g. Backend Developer" /></label>
      <label className="space-y-1.5 text-sm font-medium">Hours per week<Input type="number" min={1} max={40} value={hours} onChange={(event) => setHours(Math.min(40, Math.max(1, Number(event.target.value) || 1)))} /></label>
      <Button onClick={() => generate.mutate()} disabled={generate.isPending || role.trim().length < 2}><Sparkles className="size-4" /> Generate plan</Button>
    </CardContent></Card>
    {data ? <>
      <Card><CardHeader><div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle>{data.targetRole} roadmap</CardTitle><CardDescription>{data.note ?? "Skills are derived from your profile and roles in the current catalog."}</CardDescription></div><Badge variant="accent">{data.weeklyTargetHours ?? hours} hours/week</Badge></div></CardHeader><CardContent><div className="mb-2 flex justify-between text-sm"><span>{done} of {data.tasks.length} milestones complete</span><span>{percent}%</span></div><Progress value={percent} /></CardContent></Card>
      {data.tasks.length ? <div className="grid gap-4 md:grid-cols-2">{data.tasks.map((task) => <Card key={task.id} className={task.status === "done" ? "border-success/40" : ""}><CardHeader><div className="flex items-start justify-between gap-3"><div><p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">Phase {task.phase ?? 1}{task.skill ? ` · ${task.skill}` : ""}</p><CardTitle className="mt-1 text-base">{task.title}</CardTitle></div><Badge variant={task.status === "done" ? "success" : task.status === "in_progress" ? "accent" : "muted"}>{task.status.replace("_", " ")}</Badge></div></CardHeader><CardContent className="space-y-4"><p className="text-muted-foreground text-sm">{task.description}</p><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-muted-foreground flex items-center gap-1 text-xs"><Clock3 className="size-3.5" /> About {task.estimatedHours ?? 4} hours</span>{task.resourceUrl && <a className="text-primary inline-flex items-center gap-1 text-sm hover:underline" href={task.resourceUrl} target="_blank" rel="noreferrer"><BookOpen className="size-4" /> {task.resourceName ?? "Learning resource"}</a>}</div><Button size="sm" variant={task.status === "done" ? "outline" : "secondary"} disabled={update.isPending} onClick={() => update.mutate({ taskId: task.id, status: task.status === "done" ? "todo" : task.status === "todo" ? "in_progress" : "done" })}>{task.status === "done" ? <><Circle className="size-4" /> Reopen</> : task.status === "todo" ? <><Circle className="size-4" /> Start task</> : <><Check className="size-4" /> Mark complete</>}</Button></CardContent></Card>)}</div> : <Card><CardContent className="text-muted-foreground py-8 text-center">No gaps found from the available jobs. Add more target roles or skills to your profile to broaden the plan.</CardContent></Card>}
    </> : <Card><CardContent className="text-muted-foreground py-8 text-center">Create a target role to compare your skills with available job requirements.</CardContent></Card>}
  </div>;
}
