/**
 * SVE što se menja na jednom mestu: ime, cene, kontakt, podaci firme.
 * Vrednosti u [ZAGRADAMA] su placeholderi – zameni ih pre objave.
 * Kad promeniš ime brenda ovde, menja se na celom sajtu.
 */
export const site = {
  name: "Flipko",
  // padeži imena (koriste se u tekstu): bez Flipka, sa Flipkom
  nameGen: "Flipka",
  nameIns: "Flipkom",
  tagline: "Slikaj. Saznaj koliko vredi. Prodaj.",
  description:
    "Flipko prepozna predmet sa fotografije, proceni koliko se prodaje kod nas i napiše oglas spreman za objavu. Za Srbiju, Hrvatsku, BiH, Crnu Goru, Sloveniju i Severnu Makedoniju.",

  launchDate: "[PLANIRANI DATUM]",

  pricing: {
    freeScansPerMonth: "[BROJ]",
    freeSavedItems: "[BROJ]",
    proMonthly: "[CENA]",
    proYearly: "[CENA/GOD]",
    yearlySaving: "[UŠTEDA]",
    paymentProvider: "[PLATNI SERVIS]",
    refundPolicy: "[USLOVI POVRAĆAJA – npr. 14 dana]",
  },

  contact: {
    email: "zdravo@tryflipko.com",
    privacyEmail: "zdravo@tryflipko.com",
    replyDays: "[BROJ]",
  },

  company: {
    name: "[NAZIV FIRME]",
    address: "[ADRESA, GRAD]",
    mb: "[MB]",
    pib: "[PIB]",
    country: "[DRŽAVA]",
    court: "[GRAD]",
  },

  legal: {
    lastUpdated: "[DATUM]",
    minAge: "[16/18]",
    priceChangeNoticeDays: "[30]",
    processors: {
      hosting: "Supabase (baza) i Vercel (sajt)",
      ai: "[AI SERVIS]",
      email: "Resend",
      analytics: "Vercel Web Analytics – anonimna statistika poseta, bez kolačića",
    },
  },
} as const;

export const nav = [
  { id: "kako", label: "Kako radi", href: "/kako-radi" },
  { id: "cene", label: "Cene", href: "/cene" },
  { id: "pitanja", label: "Pitanja", href: "/pitanja" },
  { id: "onama", label: "O nama", href: "/o-nama" },
] as const;

export type NavId = (typeof nav)[number]["id"] | "pocetna" | "none";
