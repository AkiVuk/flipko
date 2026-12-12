/**
 * Zajednički tipovi i Zod šeme za landing, mobilnu aplikaciju i Supabase funkcije.
 * Pravilo: svaki podatak koji prelazi granicu (forma → API, AI → aplikacija) prolazi kroz šemu odavde.
 */
import { z } from "zod";

// ---------- Države, valute i jezici (sve bivše jugoslovenske republike) ----------
export const COUNTRIES = ["RS", "HR", "BA", "ME", "SI", "MK"] as const;
export type Country = (typeof COUNTRIES)[number];

/** Nazivi za prikaz (srpski, latinica). */
export const COUNTRY_NAMES: Record<Country, string> = {
  RS: "Srbija",
  HR: "Hrvatska",
  BA: "Bosna i Hercegovina",
  ME: "Crna Gora",
  SI: "Slovenija",
  MK: "Severna Makedonija",
};

/** Jezici oglasa. `cnr` = crnogorski (ISO 639-3). */
export const LANGUAGES = ["sr", "hr", "bs", "cnr", "sl", "mk"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Podrazumevani jezik oglasa po državi (korisnik može da izabere drugi; u BiH npr. i sr ili hr). */
export const LANGUAGE_BY_COUNTRY: Record<Country, Language> = {
  RS: "sr",
  HR: "hr",
  BA: "bs",
  ME: "cnr",
  SI: "sl",
  MK: "mk",
};

export const CURRENCY_BY_COUNTRY: Record<Country, "RSD" | "EUR" | "BAM" | "MKD"> = {
  RS: "RSD",
  HR: "EUR",
  BA: "BAM",
  ME: "EUR",
  SI: "EUR",
  MK: "MKD",
};

// ---------- Landing: lista čekanja ----------
export const waitlistSchema = z.object({
  email: z.email("Unesi ispravnu email adresu.").max(254),
  country: z.enum(COUNTRIES).optional(),
  source: z.string().max(64).optional(), // npr. "hero", "footer-cta", "tiktok"
  // honeypot: pravi korisnici ga ne vide, botovi ga popune
  website: z.string().max(0).optional(),
});
export type WaitlistInput = z.infer<typeof waitlistSchema>;

// ---------- Landing: kontakt ----------
export const CONTACT_TOPICS = [
  "Pitanje o aplikaciji",
  "Plaćanje i pretplata",
  "Predlog ili ideja",
  "Saradnja",
  "Privatnost i podaci",
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Unesi ime.").max(120),
  email: z.email("Unesi ispravnu email adresu.").max(254),
  topic: z.enum(CONTACT_TOPICS),
  message: z.string().trim().min(5, "Poruka je prekratka.").max(5000),
  website: z.string().max(0).optional(),
});
export type ContactInput = z.infer<typeof contactSchema>;

// ---------- Aplikacija: rezultat AI analize ----------
// Ovo je oblik JSON-a koji Edge funkcija traži od vision modela i proverava pre slanja aplikaciji.
export const scanResultSchema = z.object({
  item: z.object({
    title: z.string(), // "Vintage teksas jakna"
    category: z.string(), // "odeca/jakne"
    brand: z.string().nullable(),
    model: z.string().nullable(),
    condition: z.enum(["novo", "kao_novo", "dobro", "korisceno", "osteceno"]),
    attributes: z.record(z.string(), z.string()).default({}), // veličina, boja, materijal...
    missing: z.array(z.string()).default([]), // šta korisnik treba da unese ručno
  }),
  price: z
    .object({
      currency: z.enum(["RSD", "EUR", "BAM", "MKD"]),
      low: z.number().nonnegative(),
      high: z.number().nonnegative(),
      suggested: z.number().nonnegative(),
      confidence: z.enum(["niska", "srednja", "visoka"]),
      basis: z.enum(["ai", "ai+prodaje"]), // da li je procena koristila prijavljene prodaje
    })
    // AI ume da vrati nelogičan raspon – takav odgovor odbijamo umesto da ga pokažemo korisniku
    .refine((p) => p.low <= p.suggested && p.suggested <= p.high, {
      message: "Cena mora biti u rasponu: najniža ≤ predložena ≤ najviša.",
      path: ["suggested"],
    }),
  listing: z.object({
    language: z.enum(LANGUAGES),
    title: z.string().max(80),
    description: z.string().max(2000),
  }),
  warnings: z.array(z.string()).default([]), // npr. "Antikvitet – preporučujemo stručnu procenu"
});
export type ScanResult = z.infer<typeof scanResultSchema>;

// ---------- Aplikacija: prijava prodaje ----------
export const saleReportSchema = z.object({
  itemId: z.uuid(),
  soldPrice: z.number().positive(),
  currency: z.enum(["RSD", "EUR", "BAM", "MKD"]),
  country: z.enum(COUNTRIES),
  platform: z.string().max(64).optional(),
  boughtPrice: z.number().nonnegative().optional(),
});
export type SaleReport = z.infer<typeof saleReportSchema>;
