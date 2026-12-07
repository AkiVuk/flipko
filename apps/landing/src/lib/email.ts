import { env } from "./forms";

/**
 * Slanje emaila preko Resend HTTP API-ja (bez SDK-a). Samo za serverski kod.
 *
 * Ako `RESEND_API_KEY` ili `EMAIL_FROM` nisu podešeni, email se preskače (forma i dalje radi).
 * Greška u slanju se samo loguje – korisnik je već upisan u bazu i ne treba da vidi grešku zbog emaila.
 */
interface Email {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * HTML verzija istog teksta sa izričitim UTF-8. Samo tekstualni email pojedini prosleđivači (npr. ImprovMX)
 * i klijenti prikažu sa pogrešnim kodiranjem, pa č ć š đ ž postanu „?“.
 */
function toHtml(subject: string, text: string): string {
  const body = escapeHtml(text).replace(/\n/g, "<br>\n");
  return `<!DOCTYPE html><html lang="sr"><head><meta charset="utf-8"><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>${escapeHtml(subject)}</title></head><body style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#121212">${body}</body></html>`;
}

export async function sendEmail({ to, subject, text, replyTo }: Email): Promise<void> {
  const key = env("RESEND_API_KEY");
  const from = env("EMAIL_FROM");
  if (!key || !from) {
    console.info("[email] RESEND_API_KEY/EMAIL_FROM nisu podešeni – preskačem:", subject);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ from, to, subject, text, html: toHtml(subject, text), ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) console.error("[email]", res.status, await res.text());
  } catch (e) {
    console.error("[email]", e);
  }
}
