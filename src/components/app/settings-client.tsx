"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Download, Laptop, Trash } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPatch, apiPost, apiPut, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { timeAgo } from "@/lib/utils";

type AccountState = {
  name: string;
  email: string;
  emailVerified: boolean;
  settings: { emailNotifications: boolean; applicationReminders: boolean; interviewReminders: boolean; jobAlerts: boolean; productUpdates: boolean; browserNotifications: boolean } | null;
  privacy: { aiConsent: boolean; jobAlertsEnabled: boolean } | null;
  sessions: { id: string; userAgent: string | null; lastSeenAt: string; createdAt: string; current: boolean }[];
};

export function SettingsClient() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["account"], queryFn: () => apiGet<AccountState>("/api/account") });

  const [name, setName] = useState("");
  const [nameDirty, setNameDirty] = useState(false);
  const filledName = nameDirty ? name : data?.name ?? "";
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [busy, setBusy] = useState(false);

  const saveSettings = useMutation({
    mutationFn: (updates: Record<string, boolean>) => apiPut("/api/account", { type: "settings", ...updates }),
    onSuccess: () => { toast.success("Notification settings saved"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : "Save failed"),
  });
  const savePrivacy = useMutation({
    mutationFn: (updates: Record<string, boolean>) => apiPut("/api/account", { type: "privacy", ...updates }),
    onSuccess: () => { toast.success("Privacy settings saved"); qc.invalidateQueries({ queryKey: ["account"] }); },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : "Save failed"),
  });
  const saveName = useMutation({
    mutationFn: () => apiPatch("/api/account", { name: filledName }),
    onSuccess: () => { toast.success("Profile name updated"); setNameDirty(false); router.refresh(); },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : "Save failed"),
  });
  const changePassword = useMutation({
    mutationFn: () => apiPost<{ message: string }>("/api/account", pw),
    onSuccess: (d) => { toast.success(d.message); setPw({ currentPassword: "", newPassword: "", confirmPassword: "" }); },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : "Change failed"),
  });
  const revokeOthers = useMutation({
    mutationFn: () => apiPost("/api/account/export", { action: "revoke-others" }),
    onSuccess: () => { toast.success("Other sessions logged out"); qc.invalidateQueries({ queryKey: ["account"] }); },
  });
  const revokeOne = useMutation({
    mutationFn: (sessionId: string) => apiPost("/api/account/export", { action: "revoke", sessionId }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["account"] }); toast.success("Session revoked"); },
  });

  async function deleteAccount() {
    setBusy(true);
    try {
      await fetch("/api/account?confirm=DELETE", { method: "DELETE" });
      toast.success("Account deleted. Goodbye!");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not delete account.");
    } finally {
      setBusy(false);
    }
  }

  if (isLoading || !data) {
    return <div className="animate-pulse space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-xl bg-muted" />)}</div>;
  }

  const settings = data.settings ?? { emailNotifications: true, applicationReminders: true, interviewReminders: true, jobAlerts: true, productUpdates: false, browserNotifications: false };
  const privacy = data.privacy ?? { aiConsent: false, jobAlertsEnabled: true };

  return (
    <div className="space-y-6">
      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>{data.email} {data.emailVerified ? <Badge variant="success" className="ml-1">Verified</Badge> : <Badge variant="warning" className="ml-1">Not verified</Badge>}</CardDescription>
        </CardHeader>
        <CardContent>
          <Label>Display name</Label>
          <div className="mt-1.5 flex gap-2">
            <Input value={filledName} onChange={(e) => { setName(e.target.value); setNameDirty(true); }} className="max-w-sm" />
            <Button onClick={() => saveName.mutate()} disabled={!nameDirty || filledName.trim().length < 2 || saveName.isPending}>Save</Button>
          </div>
        </CardContent>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><KeyRound className="size-4" /> Change password</CardTitle>
          <CardDescription>Changing your password logs out other sessions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><Label>Current</Label><Input type="password" className="mt-1.5" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} /></div>
            <div><Label>New</Label><Input type="password" className="mt-1.5" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} /></div>
            <div><Label>Confirm new</Label><Input type="password" className="mt-1.5" value={pw.confirmPassword} onChange={(e) => setPw((p) => ({ ...p, confirmPassword: e.target.value }))} /></div>
          </div>
          <Button onClick={() => changePassword.mutate()} disabled={changePassword.isPending || !pw.currentPassword || pw.newPassword.length < 8 || pw.newPassword !== pw.confirmPassword}>Update password</Button>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader><CardTitle>Notifications</CardTitle><CardDescription>In-app now; email channels activate when configured.</CardDescription></CardHeader>
        <CardContent className="space-y-1">
          {([
            ["emailNotifications", "Email notifications", "Service emails (verification, security) are always sent"],
            ["applicationReminders", "Application follow-up reminders", "Nudges to follow up ~1 week after applying"],
            ["interviewReminders", "Interview reminders", "Before scheduled interviews"],
            ["jobAlerts", "New job matches", "When strong matches are posted"],
            ["productUpdates", "Product updates", "Occasional news about JobPilot features"],
          ] as const).map(([key, title, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2.5">
              <div><Label className="cursor-pointer">{title}</Label><p className="text-muted-foreground text-xs">{desc}</p></div>
              <Switch checked={Boolean(settings[key])} onCheckedChange={(v) => saveSettings.mutate({ [key]: v })} />
            </div>
          ))}
          <p className="text-muted-foreground border-t pt-3 text-xs">
            Browser notification delivery is not implemented in this preview; notifications appear in the app.
          </p>
        </CardContent>
      </Card>

      {/* Privacy */}
      <Card>
        <CardHeader><CardTitle>Privacy & AI consent</CardTitle><CardDescription>You decide what leaves your account.</CardDescription></CardHeader>
        <CardContent className="space-y-1">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <div><Label className="cursor-pointer">Allow external AI processing</Label><p className="text-muted-foreground text-xs">This stores your preference for a future provider. No external AI provider is connected in this preview, and profile data is not sent to one.</p></div>
            <Switch checked={Boolean(privacy.aiConsent)} onCheckedChange={(v) => savePrivacy.mutate({ aiConsent: v })} />
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <div><Label className="cursor-pointer">Job alerts</Label><p className="text-muted-foreground text-xs">Alert me when jobs matching my preferences are posted.</p></div>
            <Switch checked={Boolean(privacy.jobAlertsEnabled)} onCheckedChange={(v) => savePrivacy.mutate({ jobAlertsEnabled: v })} />
          </div>
          <Alert variant="info" className="mt-2">
            <AlertDescription>Your profile, resumes and applications are private to your account and never shared with other users.</AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>Devices currently signed in to your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="flex items-center gap-3">
                <Laptop className="text-muted-foreground size-5" />
                <div>
                  <p className="text-sm font-medium">{s.current ? "This device" : (s.userAgent ?? "Unknown device").slice(0, 60)}</p>
                  <p className="text-muted-foreground text-xs">Last active {timeAgo(s.lastSeenAt)}</p>
                </div>
              </div>
              {s.current ? (
                <Badge variant="success">Current</Badge>
              ) : (
                <Button size="sm" variant="outline" onClick={() => revokeOne.mutate(s.id)}>Revoke</Button>
              )}
            </div>
          ))}
          <Button variant="outline" onClick={() => revokeOthers.mutate()}>Log out other devices</Button>
        </CardContent>
      </Card>

      {/* Data */}
      <Card className="border-destructive/30">
        <CardHeader><CardTitle>Your data</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Download your data</p>
              <p className="text-muted-foreground text-xs">Full JSON export: profile, skills, applications, saved jobs.</p>
            </div>
            <Button variant="outline" asChild><a href="/api/account/export" download><Download className="size-4" /> Export</a></Button>
          </div>
          <Separator />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <div>
              <p className="text-sm font-medium text-destructive">Delete account</p>
              <p className="text-muted-foreground text-xs">Permanently removes your profile, resumes, applications and settings.</p>
            </div>
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
              <DialogTrigger asChild><Button variant="destructive"><Trash className="size-4" /> Delete account</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete your account?</DialogTitle>
                  <DialogDescription>This cannot be undone. Type <strong>DELETE</strong> to confirm.</DialogDescription>
                </DialogHeader>
                <Input value={deleteText} onChange={(e) => setDeleteText(e.target.value)} placeholder="DELETE" />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
                  <Button variant="destructive" disabled={deleteText !== "DELETE" || busy} onClick={deleteAccount}>{busy ? "Deleting…" : "Delete forever"}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
