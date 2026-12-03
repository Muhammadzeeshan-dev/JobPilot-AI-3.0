"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { forgotFormSchema, type ForgotInput } from "@/lib/form-schemas";
import { apiPost, ApiClientError } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { MailCheck } from "lucide-react";

export function ForgotForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotInput>({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotInput) {
    try {
      const data = await apiPost<{ message: string }>("/api/auth/forgot-password", values);
      setSentTo(values.email);
      toast.success(data.message);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Something went wrong.");
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <Alert variant="success">
          <MailCheck />
          <AlertDescription>
            If an account exists for <strong>{sentTo}</strong>, a reset link is on its way. The link expires in 1 hour.
            <span className="mt-2 block text-xs">Development tip: read the email in the Dev Mailbox at <code className="font-mono">/dev/mailbox</code>.</span>
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to login</Link>
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email address</FormLabel>
              <FormControl>
                <Input type="email" placeholder="you@example.com" autoComplete="email" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner className="size-4" />}
          Send reset link
        </Button>
      </form>
    </Form>
  );
}
