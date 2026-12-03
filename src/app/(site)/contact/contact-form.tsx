"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { apiPost, ApiClientError, applyFieldErrors } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectOption } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  topic: z.enum(["general", "feedback", "bug", "data_issue", "partnership"], { message: "Pick a topic" }),
  subject: z.string().trim().min(3, "Subject is required").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(3000),
});
type ContactInput = z.infer<typeof schema>;

export function ContactForm() {
  const form = useForm<ContactInput>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", topic: "general", subject: "", message: "" },
  });

  async function onSubmit(values: ContactInput) {
    try {
      await apiPost("/api/contact", values);
      toast.success("Message sent! We'll reply within two working days.");
      form.reset();
    } catch (err) {
      if (err instanceof ApiClientError) {
        const applied = applyFieldErrors(err.details, form.setError);
        if (!applied) toast.error(err.message);
      } else toast.error("Could not send the message. Please try again.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>Your name</FormLabel>
              <FormControl><Input placeholder="Full name" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" placeholder="you@example.com" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="topic" render={({ field }) => (
          <FormItem>
            <FormLabel>Topic</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectOption value="general">General question</SelectOption>
              <SelectOption value="feedback">Product feedback</SelectOption>
              <SelectOption value="bug">Bug report</SelectOption>
              <SelectOption value="data_issue">Wrong job / data issue</SelectOption>
              <SelectOption value="partnership">Partnership (university / employer)</SelectOption>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="subject" render={({ field }) => (
          <FormItem>
            <FormLabel>Subject</FormLabel>
            <FormControl><Input placeholder="What is this about?" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="message" render={({ field }) => (
          <FormItem>
            <FormLabel>Message</FormLabel>
            <FormControl><Textarea rows={6} placeholder="Tell us the details…" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Spinner className="size-4" />}
          Send message
        </Button>
      </form>
    </Form>
  );
}
