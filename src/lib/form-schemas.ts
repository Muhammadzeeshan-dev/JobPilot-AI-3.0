import { z } from "zod";
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  passwordField,
  personalSchema,
  educationSchema,
  experienceSchema,
  projectSchema,
  preferencesSchema,
} from "@/lib/validation";

/* Client-side form schemas mirror the server validation but avoid transform/Date outputs
   that would fight React Hook Form's string state. */
export const loginFormSchema = loginSchema;
export type LoginInput = z.input<typeof loginSchema>;

export const registerFormSchema = registerSchema;
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotFormSchema = forgotPasswordSchema;
export type ForgotInput = z.infer<typeof forgotPasswordSchema>;

export const resetFormSchema = z.object({ password: passwordField, confirmPassword: z.string() }).refine((v) => v.password === v.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});
export type ResetInput = z.input<typeof resetFormSchema>;

export const personalFormSchema = personalSchema;
export type PersonalInput = z.infer<typeof personalSchema>;

export const educationFormSchema = educationSchema.omit({ id: true, startYear: true, endYear: true }).extend({
  startYear: z.string().optional(),
  endYear: z.string().optional(),
});
export type EducationInput = z.infer<typeof educationFormSchema>;

export const experienceFormSchema = experienceSchema.omit({ id: true }).extend({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional(),
});
export type ExperienceInput = z.infer<typeof experienceFormSchema>;

export const projectFormSchema = projectSchema.omit({ id: true });
export type ProjectInput = z.infer<typeof projectFormSchema>;

export const preferencesFormSchema = preferencesSchema;
export type PreferencesInput = z.infer<typeof preferencesFormSchema>;
