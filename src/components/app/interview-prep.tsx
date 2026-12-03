"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MessageSquareText, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPost, apiPut, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type Practice = { id: string; role: string; category: string | null; difficulty: string | null; question: string; answer: string | null; feedback: { score: number; strengths: string[]; improvements: string[]; sampleAnswer?: string } | null; createdAt: string };

export function InterviewPrep() {
  const qc = useQueryClient();
  const { data: practices = [] } = useQuery({ queryKey: ["interview-practice"], queryFn: () => apiGet<Practice[]>("/api/interview-practice") });
  const [role, setRole] = useState("Frontend Developer");
  const [category, setCategory] = useState("behavioral");
  const [difficulty, setDifficulty] = useState("medium");
  const [activeId, setActiveId] = useState("");
  const [answer, setAnswer] = useState("");
  const active = practices.find((item) => item.id === activeId) ?? practices[0];
  const create = useMutation({ mutationFn: () => apiPost<Practice>("/api/interview-practice", { role, category, difficulty }), onSuccess: async (item) => { await qc.invalidateQueries({ queryKey: ["interview-practice"] }); setActiveId(item.id); setAnswer(""); }, onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not start practice.") });
  const save = useMutation({ mutationFn: () => apiPut<Practice>("/api/interview-practice", { id: active?.id, answer }), onSuccess: async (item) => { await qc.invalidateQueries({ queryKey: ["interview-practice"] }); setActiveId(item.id); toast.success("Your practice feedback is ready."); }, onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not save answer.") });
  return <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
    <Card className="h-fit"><CardHeader><CardTitle>Practice setup</CardTitle><CardDescription>Questions are curated and feedback uses a transparent offline rubric.</CardDescription></CardHeader><CardContent className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">Target role<Input value={role} maxLength={120} onChange={(event) => setRole(event.target.value)} /></label>
      <label className="block space-y-1.5 text-sm font-medium">Question type<select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={category} onChange={(event) => setCategory(event.target.value)}><option value="technical">Technical</option><option value="behavioral">Behavioral</option><option value="hr">HR</option><option value="situational">Situational</option></select></label>
      <label className="block space-y-1.5 text-sm font-medium">Difficulty<select className="h-9 w-full rounded-md border bg-card px-3 text-sm" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <Button className="w-full" onClick={() => create.mutate()} disabled={create.isPending || role.trim().length < 2}><Sparkles className="size-4" /> New question</Button>
      {practices.length > 0 && <div className="space-y-1 border-t pt-3"><p className="text-muted-foreground pb-1 text-xs font-semibold uppercase">Recent practice</p>{practices.slice(0, 8).map((item) => <button key={item.id} onClick={() => { setActiveId(item.id); setAnswer(item.answer ?? ""); }} className={`w-full truncate rounded-md px-2 py-2 text-left text-xs ${active?.id === item.id ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"}`}>{item.category} · {item.question}</button>)}</div>}
    </CardContent></Card>
    {active ? <div className="space-y-5"><Card><CardHeader><div className="flex items-center gap-2"><Badge variant="accent">{active.category}</Badge><Badge variant="muted">{active.difficulty}</Badge></div><CardTitle className="text-xl leading-8">{active.question}</CardTitle><CardDescription>Answer with a real example. Your response stays in your account.</CardDescription></CardHeader><CardContent className="space-y-3"><Textarea rows={8} maxLength={6000} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Use a real situation, what you did, and what happened…" /><div className="flex items-center justify-between"><span className="text-muted-foreground text-xs">{answer.trim().split(/\s+/).filter(Boolean).length} words</span><Button onClick={() => save.mutate()} disabled={save.isPending || answer.trim().length < 10}><Check className="size-4" /> Review my answer</Button></div></CardContent></Card>
      {active.feedback && <Card><CardHeader><div className="flex items-center justify-between"><CardTitle className="flex items-center gap-2"><MessageSquareText className="size-5" /> Practice feedback</CardTitle><Badge variant={active.feedback.score >= 70 ? "success" : "warning"}>Structure check · {active.feedback.score}/100</Badge></div><CardDescription>This score reflects answer structure signals only; it is not a hiring or readiness prediction.</CardDescription></CardHeader><CardContent className="grid gap-5 sm:grid-cols-2"><div><p className="mb-2 font-medium">What’s working</p><ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">{active.feedback.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div><div><p className="mb-2 font-medium">Try improving</p><ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">{active.feedback.improvements.map((item) => <li key={item}>{item}</li>)}</ul></div><div className="sm:col-span-2 rounded-lg bg-muted p-3"><p className="mb-1 text-sm font-medium">Answer structure</p><p className="text-muted-foreground text-sm">{active.feedback.sampleAnswer}</p></div><Button variant="outline" onClick={() => create.mutate()} disabled={create.isPending}><RotateCcw className="size-4" /> Try another question</Button></CardContent></Card>}</div> : <Card><CardContent className="text-muted-foreground flex min-h-64 flex-col items-center justify-center gap-3 text-center"><MessageSquareText className="size-8" /><p>Select a question type and start a practice session.</p></CardContent></Card>}
  </div>;
}
