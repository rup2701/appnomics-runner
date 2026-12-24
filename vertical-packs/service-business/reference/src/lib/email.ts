import type { Answer } from "@/db/schema";
import { escapeHtml } from "./html";
import { TIME_ZONE } from "./time";

export type OwnerEmail = { subject: string; text: string; html: string };

export function buildOwnerEmail(opts: {
  siteName: string;
  calledOne: string;
  answers: Answer[];
  createdAt: Date;
  link: string;
}): OwnerEmail {
  const subject = `New ${opts.calledOne} on ${opts.siteName}`.replace(/[\r\n]+/g, " ");
  const when = opts.createdAt.toLocaleString("en-US", { dateStyle: "full", timeStyle: "short", timeZone: TIME_ZONE });
  const lines = opts.answers.map((a) => `${a.label}\n${a.value || "(no answer)"}\n`);
  const text = `${subject}\n\n${lines.join("\n")}\nSent: ${when}\n\nOpen it: ${opts.link}\n`;
  const rows = opts.answers
    .map(
      (a) =>
        `<p style="margin:0 0 14px"><strong>${escapeHtml(a.label)}</strong><br>${
          a.value ? escapeHtml(a.value).replace(/\n/g, "<br>") : "<em>(no answer)</em>"
        }</p>`,
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#2a2620;line-height:1.5">
<p style="font-size:18px;margin:0 0 16px">${escapeHtml(subject)}</p>${rows}
<p style="margin:0 0 14px;color:#5f5a52">Sent: ${escapeHtml(when)}</p>
<p><a href="${escapeHtml(opts.link)}">Open it in your owner area</a></p></div>`;
  return { subject, text, html };
}

/**
 * Sends one email to the owner through Resend. Returns null when nothing was sent because
 * there is no key, true when sent, or an error message.
 */
export async function sendOwnerEmail(
  to: string,
  email: OwnerEmail,
  fetchImpl: typeof fetch = fetch,
): Promise<null | true | string> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  const url = process.env.RESEND_API_URL || "https://api.resend.com/emails";
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Appnomics <onboarding@resend.dev>",
        to: [to],
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return `The email service answered ${res.status}${body ? `: ${body.slice(0, 200)}` : ""}`;
    }
    return true;
  } catch (e) {
    return `The email service could not be reached: ${e instanceof Error ? e.message : String(e)}`;
  }
}
