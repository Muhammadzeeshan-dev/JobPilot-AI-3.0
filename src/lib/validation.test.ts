import { describe, expect, it } from "vitest";
import { registerSchema, zodToFieldErrors } from "@/lib/validation";

describe("request validation", () => {
  it("normalizes registration fields with the current Zod release", () => {
    const result = registerSchema.safeParse({
      name: "  Ayesha Khan  ",
      email: "  AYESHA@example.com ",
      password: "career123",
      confirmPassword: "career123",
      acceptTerms: true,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Ayesha Khan");
      expect(result.data.email).toBe("ayesha@example.com");
    }
  });

  it("keeps the custom terms error message", () => {
    const result = registerSchema.safeParse({
      name: "Ayesha Khan",
      email: "ayesha@example.com",
      password: "career123",
      confirmPassword: "career123",
      acceptTerms: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodToFieldErrors(result.error)).toMatchObject({
        acceptTerms: "Please accept the Terms and Privacy Policy",
      });
    }
  });

  it("maps password confirmation failures to the form field", () => {
    const result = registerSchema.safeParse({
      name: "Ayesha Khan",
      email: "ayesha@example.com",
      password: "career123",
      confirmPassword: "different123",
      acceptTerms: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodToFieldErrors(result.error).confirmPassword).toBe("Passwords do not match");
    }
  });
});
