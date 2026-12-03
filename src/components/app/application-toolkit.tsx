"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clipboard, FileText, Plus, Save, Trash } from "lucide-react";
import { toast } from "sonner";
import { apiDelete, apiGet, apiPost, apiPut, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type Draft = { id: string; jobId: string | null; companyName: string | null; jobTitle: string | null; kind: string | null; content: string; createdAt: string };
type Job = { id: string; title: string; company: { name: string } };

export function ApplicationToolkit() {
  const qc = useQueryClient();
  const { data: drafts = [] } = useQuery({ queryKey: ["cover-letter-drafts"], queryFn: () => apiGet<Draft[]>("/api/cover-letters") });
  const { data: jobs = [] } = useQuery({ queryKey: ["toolkit-jobs"], queryFn: () => apiGet<Job[]>("/api/jobs") });
  const [selectedId, setSelectedId] = useState("");
  const [jobId, setJobId] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [kind, setKind] = useState("cover_letter");
  const [content, setContent] = useState("");
  const selected = drafts.find((draft) => draft.id === selectedId);
  useEffect(() => { if (selected) { setJobId(selected.jobId ?? ""); setTitle(selected.jobTitle ?? ""); setCompany(selected.companyName ?? ""); setKind(selected.kind ?? "cover_letter"); setContent(selected.content); } }, [selected?.id]);

  const create = useMutation({ mutationFn: () => apiPost<Draft>("/api/cover-letters", { ...(jobId ? { jobId } : { jobTitle: title, companyName: company }), kind }), onSuccess: async (draft) => { await qc.invalidateQueries({ queryKey: ["cover-letter-drafts"] }); setSelectedId(draft.id); toast.success("Editable draft created. Replace every bracketed placeholder before sending."); }, onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not create draft.") });
  const save = useMutation({ mutationFn: () => apiPut<Draft>("/api/cover-letters", { id: selectedId, content }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["cover-letter-drafts"] }); toast.success("Draft saved."); }, onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not save draft.") });

  return <div className="grid gap-5 lg:grid-cols-[310px_1fr]">
    <Card className="h-fit"><CardHeader><CardTitle>Create a draft</CardTitle><CardDescription>JobPilot makes an editable template. No experience or achievements are invented.</CardDescription></CardHeader><CardContent className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">Use a catalog job (optional)<select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={jobId} onChange={(event) => { setJobId(event.target.value); const job = jobs.find((item) => item.id === event.target.value); if (job) { setTitle(job.title); setCompany(job.company.name); } }}><option value="">Enter role and company</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title} · {job.company.name}</option>)}</select></label>
      {!jobId && <><label className="block space-y-1.5 text-sm font-medium">Role<Input value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder="Frontend Developer" /></label><label className="block space-y-1.5 text-sm font-medium">Company<Input value={company} maxLength={160} onChange={(event) => setCompany(event.target.value)} placeholder="Company name" /></label></>}
      <label className="block space-y-1.5 text-sm font-medium">Draft type<select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={kind} onChange={(event) => setKind(event.target.value)}><option value="cover_letter">Cover letter</option><option value="recruiter_email">Recruiter email</option><option value="follow_up">Follow-up email</option><option value="linkedin">LinkedIn message</option><option value="intro">Short introduction</option></select></label>
      <Button className="w-full" onClick={() => create.mutate()} disabled={create.isPending || (!jobId && (!title.trim() || !company.trim()))}><Plus className="size-4" /> Create editable draft</Button>
      <div className="space-y-1 border-t pt-3"><p className="text-muted-foreground pb-1 text-xs font-semibold uppercase">Saved drafts</p>{drafts.length ? drafts.map((draft) => <button key={draft.id} onClick={() => setSelectedId(draft.id)} className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs ${selectedId === draft.id ? "bg-accent" : "hover:bg-accent/50"}`}><FileText className="size-4 shrink-0" /><span className="truncate">{draft.jobTitle} · {draft.companyName}</span></button>) : <p className="text-muted-foreground p-2 text-xs">No drafts yet.</p>}</div>
    </CardContent></Card>
    {selected ? <Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle>{selected.jobTitle} · {selected.companyName}</CardTitle><CardDescription>Edit, review every claim, then copy into the employer’s application form yourself.</CardDescription></div><Badge variant="muted">Editable · {selected.kind?.replaceAll("_", " ")}</Badge></div></CardHeader><CardContent className="space-y-4"><Textarea rows={22} maxLength={10000} value={content} onChange={(event) => setContent(event.target.value)} className="font-mono text-sm leading-6" /><div className="flex flex-wrap gap-2"><Button onClick={() => save.mutate()} disabled={save.isPending}><Save className="size-4" /> Save draft</Button><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(content); toast.success("Draft copied."); } catch { toast.error("Clipboard is unavailable. Select and copy the draft text."); } }}><Clipboard className="size-4" /> Copy text</Button><Button variant="ghost" className="text-destructive ml-auto" onClick={async () => { if (!window.confirm("Delete this draft?")) return; await apiDelete(`/api/cover-letters?id=${selected.id}`); setSelectedId(""); await qc.invalidateQueries({ queryKey: ["cover-letter-drafts"] }); }}><Trash className="size-4" /> Delete</Button></div><p className="text-muted-foreground text-xs">Before you use it: fill all bracketed text, remove anything that doesn’t apply, and confirm company and role details.</p></CardContent></Card> : <Card><CardContent className="text-muted-foreground flex min-h-72 flex-col items-center justify-center gap-3 text-center"><FileText className="size-8" /><p>Select a saved draft or create one for your next application.</p></CardContent></Card>}
  </div>;
}
