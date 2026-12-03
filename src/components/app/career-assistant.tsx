"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, MessageCircle, Plus, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPost, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id: string; role: "user" | "assistant"; content: string; createdAt: string; provider: string | null };

export function CareerAssistant() {
  const qc = useQueryClient();
  const { data: conversations = [] } = useQuery({ queryKey: ["assistant-conversations"], queryFn: () => apiGet<Conversation[]>("/api/assistant") });
  const [conversationId, setConversationId] = useState("");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const { data: conversationData } = useQuery({ queryKey: ["assistant-conversation", conversationId], queryFn: () => apiGet<{ messages: Message[] }>(`/api/assistant?conversationId=${conversationId}`), enabled: Boolean(conversationId) });
  useEffect(() => { if (conversationData) setMessages(conversationData.messages); }, [conversationData]);

  const send = useMutation({
    mutationFn: (message: string) => apiPost<{ conversationId: string; messages: Message[] }>("/api/assistant", { ...(conversationId ? { conversationId } : {}), message }),
    onSuccess: async (result) => { setConversationId(result.conversationId); setMessages((current) => [...current, ...result.messages]); setDraft(""); await qc.invalidateQueries({ queryKey: ["assistant-conversations"] }); },
    onError: (error) => toast.error(error instanceof ApiClientError ? error.message : "Could not send your message."),
  });

  const startNew = () => { setConversationId(""); setMessages([]); setDraft(""); };
  const submit = () => { const message = draft.trim(); if (message.length >= 2) send.mutate(message); };
  return <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
    <Card className="h-fit"><CardHeader><div className="flex items-center justify-between gap-2"><CardTitle className="text-base">Your chats</CardTitle><Button size="icon-sm" variant="outline" onClick={startNew} aria-label="New chat"><Plus className="size-4" /></Button></div></CardHeader><CardContent className="space-y-1 p-2">{conversations.length ? conversations.map((item) => <button key={item.id} onClick={() => setConversationId(item.id)} className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm ${conversationId === item.id ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60"}`}><MessageCircle className="size-4 shrink-0" /><span className="truncate">{item.title}</span></button>) : <p className="text-muted-foreground p-2 text-xs">No saved chats yet.</p>}</CardContent></Card>
    <Card className="flex min-h-[650px] flex-col"><CardHeader className="border-b"><div className="flex items-center gap-3"><div className="rounded-lg bg-primary/10 p-2 text-primary"><Bot className="size-5" /></div><div><CardTitle>Career assistant</CardTitle><CardDescription>Practical guidance grounded in your JobPilot workflow.</CardDescription></div><Badge variant="muted" className="ml-auto">Offline mode</Badge></div></CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
        {!messages.length ? <div className="m-auto max-w-xl space-y-4 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-accent text-primary"><Sparkles className="size-5" /></div><div><h2 className="text-lg font-semibold">What would you like to work on?</h2><p className="text-muted-foreground mt-1 text-sm">No profile data is sent to an external AI provider in this offline mode.</p></div><div className="flex flex-wrap justify-center gap-2">{["How can I improve my resume?", "Help me prepare for an interview", "What should I learn for my target role?"].map((prompt) => <Button key={prompt} size="sm" variant="outline" onClick={() => { setDraft(prompt); }}>{prompt}</Button>)}</div></div> : messages.map((message) => <div key={message.id} className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}><p className="whitespace-pre-wrap">{message.content}</p></div>)}
        <div className="mt-auto space-y-2 border-t pt-4"><Textarea rows={3} value={draft} maxLength={3000} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); } }} placeholder="Ask about resumes, interviews, job fit or skills…" /><div className="flex items-center justify-between"><p className="text-muted-foreground text-xs">Enter to send · Shift+Enter for a new line</p><Button onClick={submit} disabled={send.isPending || draft.trim().length < 2}><Send className="size-4" /> Send</Button></div></div>
      </CardContent>
    </Card>
  </div>;
}
