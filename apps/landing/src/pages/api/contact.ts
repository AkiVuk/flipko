import type { APIRoute } from "astro";
import { contactSchema } from "@flipko/shared";
import { supabaseAdmin } from "../../lib/supabase";
import { sendEmail } from "../../lib/email";
import { env, json, readBody, rateLimited, wantsJson } from "../../lib/forms";
import { site } from "../../lib/site";

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  if (rateLimited(`contact:${clientAddress ?? "unknown"}`, 3)) {
    return wantsJson(request)
      ? json({ ok: false, error: "Previše poruka. Probaj ponovo za minut." }, 429)
      : redirect("/o-nama?kontakt=greska#kontakt", 303);
  }

  const parsed = contactSchema.safeParse(await readBody(request));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Neispravan unos.";
    return wantsJson(request) ? json({ ok: false, error: msg }, 400) : redirect("/o-nama?kontakt=greska#kontakt", 303);
  }
  if (parsed.data.website) return wantsJson(request) ? json({ ok: true }) : redirect("/o-nama?kontakt=ok#kontakt", 303);

  const { name, email, topic, message } = parsed.data;
  let error: unknown = null;
  try {
    ({ error } = await supabaseAdmin().from("contact_messages").insert({ name, email, topic, message }));
  } catch (e) {
    error = e; // npr. nedostaju env promenljive
  }

  if (error) {
    console.error("[contact]", error);
    return wantsJson(request)
      ? json({ ok: false, error: "Poruka nije poslata. Probaj ponovo ili piši na email." }, 500)
      : redirect("/o-nama?kontakt=greska#kontakt", 303);
  }

  // Obaveštenje tebi; "Odgovori" u email klijentu ide direktno pošiljaocu
  const notifyTo = env("CONTACT_NOTIFY_TO");
  if (notifyTo) {
    await sendEmail({
      to: notifyTo,
      replyTo: email,
      subject: `[${site.name} kontakt] ${topic} – ${name}`,
      text: `Od: ${name} <${email}>\nTema: ${topic}\n\n${message}`,
    });
  }

  return wantsJson(request) ? json({ ok: true }) : redirect("/o-nama?kontakt=ok#kontakt", 303);
};
