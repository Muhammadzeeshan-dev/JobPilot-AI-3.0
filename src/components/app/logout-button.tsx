"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { apiPost } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function LogoutButton({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await apiPost("/api/auth/logout");
          toast.success("Logged out");
          router.push("/");
          router.refresh();
        } catch {
          toast.error("Could not log out");
          setBusy(false);
        }
      }}
    >
      {busy ? <Spinner className="size-4" /> : <LogOut className="size-4" />}
      {!iconOnly && "Log out"}
    </Button>
  );
}
