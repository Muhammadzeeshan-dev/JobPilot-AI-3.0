"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CircleCheck, Play, Trash } from "lucide-react";
import { toast } from "sonner";
import { apiDelete, apiGet, apiPatch, apiPost, apiPut, ApiClientError } from "@/lib/client-api";
import { JOB_CATEGORIES, PAKISTAN_CITIES, WORKPLACE_TYPES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectOption } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

type AlertRow = { id: string; title: string; keywords: string[]; category: string | null; locations: string[]; workplace: string | null; minSalary: number | null; isActive: boolean };
type AlertInput = { title: string; keywords: string[]; category: string; locations: string[]; workplace: "any" | "remote" | "hybrid" | "onsite"; minSalary: number | null; isActive: boolean };

export function JobAlerts() {
  const qc = useQueryClient();
  const { data: alerts = [], isLoading } = useQuery({ queryKey: ["job-alerts"], queryFn: () => apiGet<AlertRow[]>("/api/job-alerts") });
  const [title, setTitle] = useState("");
  const [keywords, setKeywords] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [workplace, setWorkplace] = useState<AlertInput["workplace"]>("any");
  const [salary, setSalary] = useState("");
  const create = useMutation({ mutationFn: () => { const data: AlertInput = { title, keywords: keywords.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 10), category, locations: location ? [location] : [], workplace, minSalary: salary ? Number(salary) : null, isActive: true }; return apiPost("/api/job-alerts", data); }, onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["job-alerts"] }); setTitle(""); toast.success("Job alert saved."); }, onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not save alert.") });
  const toggle = useMutation({ mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiPatch("/api/job-alerts", { id, isActive }), onSuccess: () => qc.invalidateQueries({ queryKey: ["job-alerts"] }) });
  const check = useMutation({ mutationFn: (id: string) => apiPut<{ count: number }>("/api/job-alerts", { id }), onSuccess: (result) => { qc.invalidateQueries({ queryKey: ["job-alerts"] }); toast.success(result.count ? `${result.count} new matching listing${result.count === 1 ? "" : "s"} found. Check notifications.` : "No newer matching jobs found."); }, onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not check this alert.") });
  return <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
    <Card className="h-fit"><CardHeader><CardTitle className="flex items-center gap-2"><Bell className="size-5" /> Create an alert</CardTitle><CardDescription>Save a search and check for newer matches when you return. Automatic scheduled email delivery needs a configured job runner.</CardDescription></CardHeader><CardContent className="space-y-3">
      <label className="block space-y-1.5 text-sm font-medium">Alert name<Input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} placeholder="Frontend roles in Lahore" /></label>
      <label className="block space-y-1.5 text-sm font-medium">Keywords <span className="text-muted-foreground font-normal">(comma-separated)</span><Input value={keywords} maxLength={400} onChange={(event) => setKeywords(event.target.value)} placeholder="React, TypeScript" /></label>
      <label className="block space-y-1.5 text-sm font-medium">Category<Select value={category} onValueChange={setCategory}><SelectOption value="">Any category</SelectOption>{JOB_CATEGORIES.map((item) => <SelectOption key={item.value} value={item.value}>{item.label}</SelectOption>)}</Select></label>
      <label className="block space-y-1.5 text-sm font-medium">City<Select value={location} onValueChange={setLocation}><SelectOption value="">Any city</SelectOption>{PAKISTAN_CITIES.map((city) => <SelectOption key={city} value={city}>{city}</SelectOption>)}</Select></label>
      <label className="block space-y-1.5 text-sm font-medium">Workplace<Select value={workplace} onValueChange={(value) => setWorkplace(value as AlertInput["workplace"])}><SelectOption value="any">Any</SelectOption>{WORKPLACE_TYPES.map((item) => <SelectOption key={item.value} value={item.value}>{item.label}</SelectOption>)}</Select></label>
      <label className="block space-y-1.5 text-sm font-medium">Minimum monthly salary (PKR)<Input type="number" min={0} value={salary} onChange={(event) => setSalary(event.target.value)} placeholder="Optional" /></label>
      <Button className="w-full" onClick={() => create.mutate()} disabled={create.isPending || title.trim().length < 2}><Bell className="size-4" /> Save alert</Button>
    </CardContent></Card>
    <div className="space-y-4">{isLoading ? <p className="text-muted-foreground py-8 text-center">Loading alerts…</p> : alerts.length ? alerts.map((alert) => <Card key={alert.id}><CardHeader><div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle className="text-base">{alert.title}</CardTitle><CardDescription>{[...alert.keywords, alert.category, ...alert.locations, alert.workplace !== "any" ? alert.workplace : null].filter(Boolean).join(" · ") || "All jobs"}{alert.minSalary ? ` · PKR ${alert.minSalary.toLocaleString()}+` : ""}</CardDescription></div><Badge variant={alert.isActive ? "success" : "muted"}>{alert.isActive ? "Active" : "Paused"}</Badge></div></CardHeader><CardContent className="flex flex-wrap gap-2"><Button size="sm" onClick={() => check.mutate(alert.id)} disabled={!alert.isActive || check.isPending}><Play className="size-4" /> Check for new matches</Button><Button size="sm" variant="outline" onClick={() => toggle.mutate({ id: alert.id, isActive: !alert.isActive })}>{alert.isActive ? "Pause" : <><CircleCheck className="size-4" /> Resume</>}</Button><Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={async () => { if (!window.confirm("Delete this alert?")) return; await apiDelete(`/api/job-alerts?id=${alert.id}`); await qc.invalidateQueries({ queryKey: ["job-alerts"] }); toast.success("Alert deleted."); }}><Trash className="size-4" /> Delete</Button></CardContent></Card>) : <Card><CardContent className="text-muted-foreground py-10 text-center">No saved alerts yet. Add the search you want to keep on the left.</CardContent></Card>}</div>
  </div>;
}
