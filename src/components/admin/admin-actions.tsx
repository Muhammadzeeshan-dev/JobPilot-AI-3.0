"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiPost, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectOption } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

/** Generic admin action button with optional reason prompt (suspend). */
export function AdminActionButton({
  action,
  payload,
  label,
  variant = "outline",
  size = "sm",
  confirmText,
  reason,
}: {
  action: string;
  payload: Record<string, unknown>;
  label: string;
  variant?: "default" | "outline" | "destructive" | "ghost" | "secondary";
  size?: "sm" | "default" | "icon-sm";
  confirmText?: string;
  reason?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  async function run() {
    setBusy(true);
    try {
      await apiPost("/api/admin/actions", { action, ...payload, ...(reason ? { suspendedReason: note } : {}) });
      toast.success(`${label} — done`);
      setOpen(false);
      setNote("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  if (confirmText || reason) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant={variant} size={size}>{label}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmText ?? label}</DialogTitle>
            {reason && <DialogDescription>Add a short reason shown to the user.</DialogDescription>}
          </DialogHeader>
          {reason && <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason (optional)" />}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant={variant === "destructive" ? "destructive" : "default"} onClick={run} disabled={busy}>
              {busy && <Spinner className="size-4" />} Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Button variant={variant} size={size} disabled={busy} onClick={run}>
      {busy && <Spinner className="size-3.5" />} {label}
    </Button>
  );
}

/** Inline create dialogs for sources/skills/companies/announcements. */
export function AdminCreateDialog({
  trigger,
  title,
  description,
  fields,
  actionName,
  extraPayload,
}: {
  trigger: string;
  title: string;
  description?: string;
  fields: Array<{ key: string; label: string; type?: "text" | "textarea" | "select" | "switch" | "tags"; options?: string[]; placeholder?: string; defaultValue?: string | boolean }>;
  actionName: string;
  extraPayload?: Record<string, unknown>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<Record<string, string | boolean>>(
    Object.fromEntries(fields.map((f) => [f.key, f.defaultValue ?? ""]))
  );

  async function submit() {
    setBusy(true);
    try {
      const data: Record<string, unknown> = { ...values };
      if (data.tags !== undefined || fields.some((f) => f.type === "tags")) {
        for (const f of fields) {
          if (f.type === "tags") data[f.key] = String(values[f.key] ?? "").split(",").map((t) => t.trim()).filter(Boolean);
        }
      }
      for (const f of fields) if (f.type === "switch") data[f.key] = Boolean(values[f.key]);
      await apiPost("/api/admin/actions", { action: actionName, data, ...extraPayload });
      toast.success(title + " — created");
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm">{trigger}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-3">
          {fields.map((f) => (
            <div key={f.key}>
              {f.type !== "switch" && <Label>{f.label}</Label>}
              {f.type === "textarea" ? (
                <Textarea className="mt-1.5" rows={3} value={String(values[f.key] ?? "")} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} placeholder={f.placeholder} />
              ) : f.type === "select" ? (
                <Select className="mt-1.5" value={String(values[f.key] ?? "")} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}>
                  {f.options?.map((o) => <SelectOption key={o} value={o}>{o}</SelectOption>)}
                </Select>
              ) : f.type === "switch" ? (
                <div className="flex items-center justify-between rounded-lg border p-2.5">
                  <Label className="cursor-pointer">{f.label}</Label>
                  <Switch checked={Boolean(values[f.key])} onCheckedChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
                </div>
              ) : f.type === "tags" ? (
                <Input className="mt-1.5" value={String(values[f.key] ?? "")} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} placeholder={f.placeholder ?? "comma,separated"} />
              ) : (
                <Input className="mt-1.5" value={String(values[f.key] ?? "")} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} placeholder={f.placeholder} />
              )}
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy && <Spinner className="size-4" />} Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
