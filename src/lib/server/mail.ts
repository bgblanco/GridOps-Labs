/**
 * Server-only email delivery (never imported by client code, so the key stays
 * secret). All site requests — contact inquiries, scenario feedback, and
 * Field-Test sign-ups — are delivered to LEAD_TO_EMAIL.
 *
 * Required env in production (set in Vercel):
 *   RESEND_API_KEY   — server secret. When absent, nothing is emailed (delivered:false).
 *   LEAD_TO_EMAIL    — destination inbox (defaults to info@sentinelpeaksolutions.com).
 *   LEAD_FROM_EMAIL  — a sender on a domain verified in Resend,
 *                      e.g. "GridOps Labs <leads@gridopslabs.com>".
 */

export const LEAD_TO = process.env.LEAD_TO_EMAIL || "info@sentinelpeaksolutions.com";
const FROM = process.env.LEAD_FROM_EMAIL || "GridOps Labs <onboarding@resend.dev>";
const KEY = process.env.RESEND_API_KEY || "";

export const mailConfigured = () => Boolean(KEY);

export interface SendResult {
  delivered: boolean;
  reason?: string;
}

/** Send one email via the Resend REST API. Returns delivered:false (never throws) when unconfigured or on failure. */
export async function sendMail(opts: { to?: string; subject: string; text: string; replyTo?: string }): Promise<SendResult> {
  if (!KEY) {
    console.warn(`[mail] RESEND_API_KEY not set — not delivered: ${opts.subject}`);
    return { delivered: false, reason: "email not configured" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [opts.to || LEAD_TO], subject: opts.subject, text: opts.text, reply_to: opts.replyTo }),
    });
    if (!res.ok) {
      console.error("[mail] delivery failed", res.status, await res.text().catch(() => ""));
      return { delivered: false, reason: `provider ${res.status}` };
    }
    return { delivered: true };
  } catch (err) {
    console.error("[mail] error", err);
    return { delivered: false, reason: "network error" };
  }
}
