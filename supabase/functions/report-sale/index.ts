/**
 * Edge funkcija `report-sale` – jedini način da se upiše prodaja u `sales` (baza cena).
 *
 * Zašto ne direktan insert iz aplikacije: tabela `sales` je osnova procena za sve korisnike,
 * pa jedan zlonameran korisnik ne sme da je zatrpa izmišljenim cenama.
 *
 * Provere:
 *  1. korisnik je prijavljen (JWT),
 *  2. ulaz prolazi `saleReportSchema`,
 *  3. predmet postoji, njegov je i nije već prodat,
 *  4. valuta odgovara državi,
 *  5. najviše MAX_PER_DAY prijava u 24 h,
 *  6. cena daleko od AI procene → prodaja se čuva, ali `trusted = false` (ne ulazi u procene).
 *
 * Poziv iz aplikacije: supabase.functions.invoke("report-sale", { body: SaleReport })
 */
import { createClient } from "@supabase/supabase-js";
import { CURRENCY_BY_COUNTRY, saleReportSchema, scanResultSchema } from "../../../packages/shared/src/index.ts";

const MAX_PER_DAY = 30;
// Prodaja je "sumnjiva" ako je ispod 20 % predložene cene ili iznad 5× gornje granice procene.
const LOW_FACTOR = 0.2;
const HIGH_FACTOR = 5;

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Samo POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // 1) Ko zove
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return json({ ok: false, error: "Prijavi se ponovo." }, 401);
  const userId = auth.user.id;

  // 2) Šta šalje
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ ok: false, error: "Neispravan zahtev." }, 400);
  }
  const parsed = saleReportSchema.safeParse(raw);
  if (!parsed.success) {
    return json({ ok: false, error: parsed.error.issues[0]?.message ?? "Neispravan unos." }, 400);
  }
  const sale = parsed.data;

  // 4) Valuta mora da odgovara državi
  if (CURRENCY_BY_COUNTRY[sale.country] !== sale.currency) {
    return json({ ok: false, error: "Valuta ne odgovara državi." }, 400);
  }

  // 3) Predmet je korisnikov i nije prodat
  const { data: item, error: itemError } = await admin
    .from("items")
    .select("id, category, brand, condition, status, scan")
    .eq("id", sale.itemId)
    .eq("user_id", userId)
    .maybeSingle();
  if (itemError) {
    console.error("[report-sale] item", itemError);
    return json({ ok: false, error: "Nešto nije u redu. Probaj ponovo." }, 500);
  }
  if (!item) return json({ ok: false, error: "Predmet ne postoji." }, 404);
  if (item.status === "sold") return json({ ok: false, error: "Ovaj predmet je već prijavljen kao prodat." }, 409);

  // 5) Ograničenje broja prijava
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await admin
    .from("sales")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("sold_at", since);
  if (countError) {
    console.error("[report-sale] count", countError);
    return json({ ok: false, error: "Nešto nije u redu. Probaj ponovo." }, 500);
  }
  if ((count ?? 0) >= MAX_PER_DAY) {
    return json({ ok: false, error: "Previše prijava danas. Probaj ponovo sutra." }, 429);
  }

  // 6) Da li cena ima smisla u odnosu na AI procenu
  let trusted = true;
  const scan = scanResultSchema.safeParse(item.scan);
  if (scan.success && scan.data.price.currency === sale.currency) {
    const { suggested, high } = scan.data.price;
    if (sale.soldPrice < suggested * LOW_FACTOR || sale.soldPrice > high * HIGH_FACTOR) trusted = false;
  } else {
    // Bez uporedive procene ne možemo da proverimo cenu → ne ulazi u bazu cena.
    trusted = false;
  }

  const { error: insertError } = await admin.from("sales").insert({
    item_id: item.id,
    user_id: userId,
    category: item.category,
    brand: item.brand,
    condition: item.condition,
    country: sale.country,
    currency: sale.currency,
    sold_price: sale.soldPrice,
    platform: sale.platform ?? null,
    trusted,
  });
  if (insertError) {
    // 23505 = unique (predmet je u međuvremenu već prijavljen)
    if (insertError.code === "23505") {
      return json({ ok: false, error: "Ovaj predmet je već prijavljen kao prodat." }, 409);
    }
    console.error("[report-sale] insert", insertError);
    return json({ ok: false, error: "Nešto nije u redu. Probaj ponovo." }, 500);
  }

  const update: Record<string, unknown> = { status: "sold" };
  if (sale.boughtPrice !== undefined) update.bought_price = sale.boughtPrice;
  const { error: updateError } = await admin.from("items").update(update).eq("id", item.id);
  if (updateError) console.error("[report-sale] item update", updateError);

  return json({ ok: true, trusted });
});
