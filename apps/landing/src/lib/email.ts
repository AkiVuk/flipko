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
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) console.error("[email]", res.status, await res.text());
  } catch (e) {
    console.error("[email]", e);
  }
}
