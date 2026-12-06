import type { APIRoute } from "astro";
import { waitlistSchema } from "@flipko/shared";
import { supabaseAdmin } from "../../lib/supabase";
import { sendEmail } from "../../lib/email";
import { json, readBody, rateLimited, wantsJson } from "../../lib/forms";
import { site } from "../../lib/site";

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  if (rateLimited(`waitlist:${clientAddress ?? "unknown"}`)) {
    return wantsJson(request)
      ? json({ ok: false, error: "Previše pokušaja. Probaj ponovo za minut." }, 429)
      : redirect("/?lista=greska#lista", 303);
  }

  const parsed = waitlistSchema.safeParse(await readBody(request));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Neispravan unos.";
    return wantsJson(request) ? json({ ok: false, error: msg }, 400) : redirect("/?lista=greska#lista", 303);
  }

  // Honeypot popunjen → tiho "uspeh" da bot ne zna
  if (parsed.data.website) return wantsJson(request) ? json({ ok: true }) : redirect("/?lista=ok#lista", 303);

  const { country, source } = parsed.data;
  const email = parsed.data.email.toLowerCase();
  let error: unknown = null;
  let inserted = false;
  try {
    // .select() vraća red samo ako je zaista upisan (duplikat se ignoriše) → email šaljemo samo jednom
    const res = await supabaseAdmin()
      .from("waitlist")
      .upsert({ email, country, source }, { onConflict: "email", ignoreDuplicates: true })
      .select("id");
    error = res.error;
    inserted = (res.data?.length ?? 0) > 0;
  } catch (e) {
    error = e; // npr. nedostaju env promenljive
  }

  if (error) {
    console.error("[waitlist]", error);
    return wantsJson(request)
      ? json({ ok: false, error: "Nešto nije u redu. Probaj ponovo." }, 500)
      : redirect("/?lista=greska#lista", 303);
  }

  if (inserted) {
    await sendEmail({
      to: email,
      subject: `Na listi si – ${site.name}`,
      text: [
        "Zdravo!",
        "",
        `Hvala što si se prijavio/la na listu čekanja za ${site.nameGen}.`,
        "Javljamo ti se pre svih kad aplikacija bude spremna – bez spama, samo važne vesti.",
        "",
        "Ako se nisi ti prijavio/la, slobodno ignoriši ovaj email.",
        "",
        `Tim ${site.nameGen}`,
      ].join("\n"),
    });
  }

  return wantsJson(request) ? json({ ok: true }) : redirect("/?lista=ok#lista", 303);
};
