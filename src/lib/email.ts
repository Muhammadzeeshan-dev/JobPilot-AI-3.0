import { getDb, schema } from "@/lib/db";

export type EmailInput = { to: string; subject: string; html: string };

export type SendResult = { provider: "resend" | "outbox"; id?: string };

/**
 * Sends an email via Resend when RESEND_API_KEY is configured.
 * Otherwise the email is stored in the dev outbox (readable at /dev/mailbox) so that
 * verification and password-reset flows remain fully testable without a mail provider.
 */
export async function sendEmail(input: EmailInput): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "JobPilot AI <no-reply@jobpilot.pk>",
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Email provider error (${res.status}): ${text.slice(0, 200)}`);
    }
    const data = (await res.json().catch(() => ({}))) as { id?: string };
    return { provider: "resend", id: data.id };
  }

  const db = await getDb();
  const [row] = await db
    .insert(schema.emailOutbox)
    .values({ toEmail: input.to, subject: input.subject, html: input.html })
    .returning({ id: schema.emailOutbox.id });
  console.log(`[email] captured in dev outbox → ${input.to} (${input.subject})`);
  return { provider: "outbox", id: row.id };
}

/* ───────────────────────── templates ───────────────────────── */

const baseHtml = (title: string, body: string, preheader = "") => `
<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f7f9fc;font-family:Inter,Arial,sans-serif;color:#142033;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f9fc;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid #e1e7f0;padding:32px;">
          <tr><td style="padding-bottom:20px;font-size:20px;font-weight:700;color:#0b1b33;">JobPilot <span style="background:#2563eb;color:#fff;font-size:11px;padding:2px 6px;border-radius:6px;vertical-align:middle;margin-left:4px;">AI 3.0</span></td></tr>
          <tr><td style="font-size:18px;font-weight:600;padding-bottom:12px;">${title}</td></tr>
          <tr><td style="font-size:14px;line-height:1.6;color:#334155;">${body}</td></tr>
          <tr><td style="padding-top:24px;font-size:12px;color:#64748b;border-top:1px solid #e1e7f0;margin-top:24px;">If you did not request this, you can safely ignore this email.</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

const button = (url: string, label: string) =>
  `<a href="${url}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:10px;margin:16px 0;">${label}</a>`;

export const emailTemplates = {
  verifyEmail(name: string, url: string): EmailInput {
    return {
      to: "",
      subject: "Confirm your email address",
      html: baseHtml(
        "Welcome to JobPilot AI",
        `<p>Hi ${escapeHtml(name)},</p><p>Confirm your email address to unlock your personalised dashboard, job matches and resume tools.</p>${button(url, "Confirm email")}<p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br>${escapeHtml(url)}</p><p>This link expires in 24 hours.</p>`,
        "Confirm your email to start using JobPilot AI"
      ),
    };
  },
  resetPassword(name: string, url: string): EmailInput {
    return {
      to: "",
      subject: "Reset your JobPilot password",
      html: baseHtml(
        "Reset your password",
        `<p>Hi ${escapeHtml(name)},</p><p>We received a request to reset your password. Click the button below to choose a new one.</p>${button(url, "Reset password")}<p style="font-size:12px;color:#64748b;">Or paste this link into your browser:<br>${escapeHtml(url)}</p><p>This link expires in 1 hour and can be used only once.</p>`,
        "Choose a new password for your JobPilot account"
      ),
    };
  },
  passwordChanged(name: string): EmailInput {
    return {
      to: "",
      subject: "Your JobPilot password was changed",
      html: baseHtml(
        "Password changed",
        `<p>Hi ${escapeHtml(name)},</p><p>Your JobPilot AI password was just updated. If this was you, no further action is needed.</p><p>If you did not make this change, <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/forgot-password" style="color:#2563eb;">reset your password immediately</a> and contact support.</p>`,
        "Your password was updated"
      ),
    };
  },
  welcome(name: string): EmailInput {
    return {
      to: "",
      subject: "You're in — here's how to get the most from JobPilot",
      html: baseHtml(
        "Your career co-pilot is ready",
        `<p>Hi ${escapeHtml(name)},</p><p>Your email is verified. Here is the fastest way to see value:</p><ol style="padding-left:18px;line-height:1.8;"><li>Complete your 6-step profile (takes ~5 minutes).</li><li>Review jobs matched to your skills and Pakistan eligibility.</li><li>Track every application in one board.</li></ol>${button(`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/onboarding`, "Complete your profile")}`,
        "Complete your profile to unlock job matches"
      ),
    };
  },
};

export async function deliver(template: EmailInput, to: string) {
  return sendEmail({ ...template, to });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}
