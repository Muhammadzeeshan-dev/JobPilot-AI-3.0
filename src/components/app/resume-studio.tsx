"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, Plus, Save, Sparkles, Trash } from "lucide-react";
import { toast } from "sonner";
import { apiDelete, apiGet, apiPost, apiPut, ApiClientError } from "@/lib/client-api";
import type { ResumeContent } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type ResumeRow = { id: string; title: string; isDefault: boolean; updatedAt: string; latestVersion: { id: string; versionNumber: number; content: ResumeContent } | null };
type Analysis = { overallScore: number; breakdown: Record<string, number>; matchedKeywords: string[]; missingKeywords: string[]; suggestions: Array<{ title: string; detail: string; severity: string }> };

export function ResumeStudio({ mode = "builder" }: { mode?: "builder" | "ats" }) {
  const qc = useQueryClient();
  const { data: resumes = [], isLoading } = useQuery({ queryKey: ["resumes"], queryFn: () => apiGet<ResumeRow[]>("/api/resumes") });
  const { data: jobs = [] } = useQuery({ queryKey: ["resume-jobs"], queryFn: () => apiGet<Array<{ id: string; title: string; company: { name: string } }>>("/api/jobs?limit=50") , enabled: mode === "ats" });
  const [selectedId, setSelectedId] = useState("");
  const selected = resumes.find((resume) => resume.id === selectedId) ?? resumes[0];
  const [title, setTitle] = useState("");
  const [content, setContent] = useState<ResumeContent | null>(null);
  const [jobId, setJobId] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  useEffect(() => {
    if (!selected) { setContent(null); return; }
    setSelectedId(selected.id);
    setTitle(selected.title);
    setContent(selected.latestVersion?.content ?? null);
    setAnalysis(null);
  }, [selected?.id, selected?.latestVersion?.id]);

  const create = useMutation({
    mutationFn: () => apiPost<ResumeRow>("/api/resumes", { title: "My resume" }),
    onSuccess: async (created) => { await qc.invalidateQueries({ queryKey: ["resumes"] }); setSelectedId(created.id); toast.success("Resume created from your profile."); },
    onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not create resume."),
  });
  const save = useMutation({
    mutationFn: () => apiPut("/api/resumes", { id: selected?.id, title, content }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["resumes"] }); toast.success("New resume version saved."); },
    onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not save resume."),
  });

  const visibleSections = useMemo(() => (content?.sections ?? []).filter((section) => section.visible), [content]);
  const runAnalysis = async () => {
    if (!selected) return toast.error("Create or select a resume first.");
    try {
      const result = await apiPost<Analysis>("/api/resumes/analyze", { resumeId: selected.id, ...(jobId ? { jobId } : {}) });
      setAnalysis(result);
    } catch (error) { toast.error(error instanceof ApiClientError ? error.message : "Analysis failed."); }
  };

  if (isLoading) return <div className="text-muted-foreground py-10 text-center">Loading your resumes…</div>;
  if (!resumes.length) return <Card><CardHeader><CardTitle>{mode === "ats" ? "Start with a resume" : "Create your first resume"}</CardTitle><CardDescription>JobPilot builds an editable draft from the profile information you provided.</CardDescription></CardHeader><CardContent><Button onClick={() => create.mutate()} disabled={create.isPending}><Plus className="size-4" /> Build from my profile</Button></CardContent></Card>;
  if (!selected || !content) return null;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div className="flex flex-wrap gap-2">{resumes.map((resume) => <Button key={resume.id} size="sm" variant={selected.id === resume.id ? "default" : "outline"} onClick={() => setSelectedId(resume.id)}>{resume.title}{resume.isDefault ? " · Default" : ""}</Button>)}</div>
      <Button variant="outline" onClick={() => create.mutate()} disabled={create.isPending}><Plus className="size-4" /> New version</Button>
    </div>

    {mode === "builder" ? <div className="grid gap-6 xl:grid-cols-[minmax(280px,0.8fr)_minmax(420px,1.2fr)]">
      <Card className="print:hidden"><CardHeader><CardTitle className="flex items-center gap-2"><FileText className="size-5" /> Resume editor</CardTitle><CardDescription>Keep every statement accurate and specific to your experience.</CardDescription></CardHeader><CardContent className="space-y-4">
        <label className="block space-y-1.5 text-sm font-medium">Resume name<Input value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="block space-y-1.5 text-sm font-medium">Professional summary<Textarea rows={6} maxLength={2000} value={content.summary} onChange={(event) => setContent({ ...content, summary: event.target.value })} placeholder="Summarize your real experience, strengths and target role." /></label>
        <label className="block space-y-1.5 text-sm font-medium">Template<select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={content.template} onChange={(event) => setContent({ ...content, template: event.target.value as ResumeContent["template"] })}><option value="classic">Classic</option><option value="modern">Modern</option><option value="minimal">Minimal</option><option value="compact">Compact</option></select></label>
        <div className="space-y-2"><p className="text-sm font-medium">Sections</p>{content.sections.map((section) => <label key={section.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={section.visible} onChange={(event) => setContent({ ...content, sections: content.sections.map((item) => item.id === section.id ? { ...item, visible: event.target.checked } : item) })} />{section.type[0].toUpperCase() + section.type.slice(1)}</label>)}</div>
        <div className="flex flex-wrap gap-2"><Button onClick={() => save.mutate()} disabled={save.isPending}><Save className="size-4" /> Save version</Button><Button variant="outline" onClick={() => window.print()}><Download className="size-4" /> Print / Save PDF</Button></div>
        <p className="text-muted-foreground text-xs">PDF export uses your browser’s print dialog. Choose “Save as PDF”. The ATS score is a local heuristic, not an employer’s actual ATS result.</p>
      </CardContent></Card>
      <ResumePreview content={content} title={title} sections={visibleSections.map((section) => section.type)} />
    </div> : <div className="grid gap-6 lg:grid-cols-[minmax(260px,0.7fr)_minmax(420px,1.3fr)]">
      <Card className="print:hidden"><CardHeader><CardTitle>ATS analyzer</CardTitle><CardDescription>Run a transparent, local heuristic against your saved resume.</CardDescription></CardHeader><CardContent className="space-y-4">
        <label className="block space-y-1.5 text-sm font-medium">Compare with a job (optional)<select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={jobId} onChange={(event) => setJobId(event.target.value)}><option value="">General resume check</option>{jobs.map((job) => <option value={job.id} key={job.id}>{job.title} · {job.company.name}</option>)}</select></label>
        <Button onClick={runAnalysis}><Sparkles className="size-4" /> Analyze resume</Button>
        {analysis && <div className="space-y-3 rounded-lg border p-4"><div className="flex items-center justify-between"><span className="font-medium">Estimated score</span><Badge variant={analysis.overallScore >= 75 ? "success" : "warning"}>{analysis.overallScore}/100</Badge></div>{Object.entries(analysis.breakdown).map(([label, score]) => <div key={label} className="flex justify-between text-sm"><span className="capitalize text-muted-foreground">{label.replace(/([A-Z])/g, " $1")}</span><span>{score}%</span></div>)}</div>}
      </CardContent></Card>
      <div className="space-y-5"><ResumePreview content={content} title={title} sections={visibleSections.map((section) => section.type)} />{analysis && <Card><CardHeader><CardTitle>Improvement checklist</CardTitle><CardDescription>Suggestions are based only on the saved profile fields and selected job skills.</CardDescription></CardHeader><CardContent className="space-y-3">{analysis.suggestions.length ? analysis.suggestions.map((suggestion) => <div key={suggestion.title}><p className="font-medium">{suggestion.title}</p><p className="text-muted-foreground text-sm">{suggestion.detail}</p></div>) : <p className="text-sm">No checklist items found for these inputs.</p>}{analysis.missingKeywords.length > 0 && <p className="text-sm"><strong>Missing job skills:</strong> {analysis.missingKeywords.join(", ")}</p>}</CardContent></Card>}</div>
    </div>}
    <div className="print:hidden flex justify-end"><Button variant="ghost" className="text-destructive" onClick={async () => { if (!window.confirm("Delete this resume and its versions?")) return; try { await apiDelete(`/api/resumes?id=${selected.id}`); setSelectedId(""); await qc.invalidateQueries({ queryKey: ["resumes"] }); toast.success("Resume deleted."); } catch { toast.error("Could not delete resume."); } }}><Trash className="size-4" /> Delete resume</Button></div>
  </div>;
}

function ResumePreview({ content, title, sections }: { content: ResumeContent; title: string; sections: string[] }) {
  const profile = content.profile;
  return <article className="resume-print min-h-[720px] rounded-xl border bg-white p-8 text-slate-900 shadow-sm sm:p-12" style={{ borderTop: `5px solid ${content.accentColor}` }}>
    <header className="border-b border-slate-200 pb-5"><h2 className="text-3xl font-bold tracking-tight">{profile?.name || "Your name"}</h2><p className="mt-1 text-lg" style={{ color: content.accentColor }}>{profile?.headline || title}</p><p className="mt-2 text-sm text-slate-600">{[profile?.email, profile?.phone, profile?.city].filter(Boolean).join(" · ")}</p></header>
    {sections.includes("summary") && content.summary && <ResumeSection title="Profile"><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{content.summary}</p></ResumeSection>}
    {sections.includes("experience") && (content.experience?.length ?? 0) > 0 && <ResumeSection title="Experience">{content.experience!.map((item, index) => <div key={`${item.company}-${index}`} className="mb-4"><div className="flex justify-between gap-3"><strong>{item.title}</strong><span className="text-sm text-slate-500">{item.dates}</span></div><p className="text-sm" style={{ color: content.accentColor }}>{item.company}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-700">{item.description}</p></div>)}</ResumeSection>}
    {sections.includes("education") && (content.education?.length ?? 0) > 0 && <ResumeSection title="Education">{content.education!.map((item, index) => <p key={`${item.institution}-${index}`} className="mb-2 text-sm"><strong>{item.degree}{item.field ? `, ${item.field}` : ""}</strong> · {item.institution} <span className="text-slate-500">{item.years}</span></p>)}</ResumeSection>}
    {sections.includes("skills") && (content.skills?.length ?? 0) > 0 && <ResumeSection title="Skills"><p className="text-sm leading-6">{content.skills!.join(" · ")}</p></ResumeSection>}
    {sections.includes("projects") && (content.projects?.length ?? 0) > 0 && <ResumeSection title="Projects">{content.projects!.map((item, index) => <div key={`${item.title}-${index}`} className="mb-3"><strong>{item.title}</strong><p className="text-sm text-slate-700">{item.description}</p><p className="text-xs text-slate-500">{item.technologies.join(" · ")} {item.link}</p></div>)}</ResumeSection>}
    {sections.includes("certifications") && (content.certifications?.length ?? 0) > 0 && <ResumeSection title="Certifications">{content.certifications!.map((item, index) => <p key={`${item.name}-${index}`} className="text-sm"><strong>{item.name}</strong> · {item.issuer} · {item.date}</p>)}</ResumeSection>}
    {sections.includes("languages") && (content.languages?.length ?? 0) > 0 && <ResumeSection title="Languages">{content.languages!.map((item, index) => <span key={`${item.name}-${index}`} className="mr-4 text-sm">{item.name} · {item.proficiency}</span>)}</ResumeSection>}
  </article>;
}

function ResumeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-6"><h3 className="mb-3 border-b border-slate-200 pb-1 text-sm font-bold uppercase tracking-[0.14em] text-slate-800">{title}</h3>{children}</section>;
}
