/**
 * Odakle je posetilac došao: ?src=tiktok ili ?utm_source=instagram u linku.
 * Pamti se za celu posetu (sessionStorage), da se računa i ako se prijavi na drugoj stranici.
 * Uz prijavu na listu šalje se kao „tiktok/hero“ (kampanja / mesto forme na sajtu).
 */
const KEY = "flipko-src";

const clean = (v: string | null) =>
  (v ?? "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);

/** Poziva se na svakoj stranici (Base.astro). Prvi izvor u poseti ima prednost. */
export function rememberSource(): void {
  try {
    const q = new URLSearchParams(location.search);
    const src = clean(q.get("src") ?? q.get("utm_source"));
    if (src && !sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, src);
  } catch {
    // sessionStorage nije dostupan (npr. privatni režim) – samo ne pratimo izvor
  }
}

/** Izvor za slanje uz formu: „kampanja/mesto“ ili samo mesto forme ako nema kampanje. */
export function withCampaign(formSource: string): string {
  try {
    const src = sessionStorage.getItem(KEY);
    return (src ? `${src}/${formSource}` : formSource).slice(0, 64);
  } catch {
    return formSource;
  }
}
