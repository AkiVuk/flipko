# Kontekst projekta za AI asistenta

Flipko (radni naziv): AI aplikacija za preprodavce u ex-Yu regionu. Slikaš predmet → prepoznavanje → okvirna
cena na domaćem tržištu (RSD/EUR/BAM/MKD) → oglas na srpskom/hrvatskom/bosanskom/crnogorskom/slovenačkom/makedonskom.
Tržišta: svih 6 bivših republika (RS, HR, BA, ME, SI, MK), bez Kosova – odluka vlasnika. Detaljan plan: `docs/PROJEKAT.md`.

## Stack
- pnpm monorepo (`apps/*`, `packages/*`), Node ≥ 22.23.4, **pnpm 10.28.0** (pnpm 12 tiho pukne).
  Windows: `pnpm build` traži uključen Developer Mode (symlinkovi Vercel adaptera).
- `apps/landing`: Astro 7 + Tailwind v4 (`@tailwindcss/vite`), adapter `@astrojs/vercel`. Stranice statične,
  `src/pages/api/*` su serverske rute (`export const prerender = false`).
- `packages/shared`: Zod 4 šeme i tipovi (izvozi se direktno `src/index.ts`, bez build koraka).
- `supabase/`: Postgres migracije, konfiguracija `config.jsonc`, Edge funkcije (Deno) u `supabase/functions/`
  (`report-sale` postoji; `scan` je sledeća).
- `apps/mobile` (faza 2): Expo + Expo Router + NativeWind + TanStack Query.

## Pravila
- Sav tekst za korisnike je na **srpskom latinici**, obraćanje sa „ti“, kratko i iskreno.
- Nikad ne tvrdi da je procena garantovana; uvek „okvirna“.
- Placeholderi su u obliku `[OVAKO]` i žive u `apps/landing/src/lib/site.ts` – ne hardkoduj ih po stranicama.
- **Na sajtu nikad ne navodi imena servisa** koje koristimo (hosting, baza, AI, email, analitika, plaćanje) – ni u
  politici privatnosti. Samo kategorije („AI servis“, „servis za slanje emailova“) – odluka vlasnika.
- Ime brenda uvek iz `site.name` / `site.nameGen` (Flipka) / `site.nameIns` (Flipkom).
- Dizajn: koristi tokene iz `src/styles/global.css` (`ink`, `paper`, `lime`, `body`, `muted`…) i klase
  `.btn .btn-dark .btn-outline .btn-lime .card .h2 .eyebrow .faq .lift .link-arrow`. Ivice `border-ink`,
  „tvrde“ senke `shadow-[12px_12px_0_…]`. Dugmad za prijavu i „Pošalji poruku“ su **bez senke** (`.btn-flat`).
  Meni u zaglavlju i prekidač Mesečno/Godišnje se ne podvlače na hover.
- Animacije: novi blokovi dobijaju `data-reveal` (+ `--d` kašnjenje); sve u `src/lib/motion.ts` i dnu `global.css`.
  Mora da radi i sa „smanji animacije“ i bez JS-a. Detalji: `docs/PROJEKAT.md`, poglavlje 8.
- Pri doterivanju **ne uklanjaj postojeće efekte i funkcije** bez pitanja – samo dodaj ili predloži.
- Pristupačnost: pravi `<button>`/`<a>`/`<label>`, kontrast ≥ 4.5:1, dodirne površine ≥ 44 px.
- Responsive: mora da radi od 320 px. Mreže sa `minmax(min(Npx,100%),1fr)`, kartice `p-6 sm:p-9`;
  ispod 768 px zaglavlje ima hamburger meni. Detalji: `docs/PROJEKAT.md`, poglavlje 8.
- Svaki podatak sa granice (forma, AI odgovor) validiraj Zod šemom iz `@flipko/shared`.
- `SUPABASE_SERVICE_ROLE_KEY` samo u serverskom kodu (`src/lib/supabase.ts`). RLS je uključen na svim tabelama.
- Nova tabela/kolona = nova migracija u `supabase/migrations/`. Uz nju odluči i GRANT/REVOKE po kolonama:
  RLS štiti redove, ne kolone.
- Korisnik (anon/authenticated) nikad ne piše direktno u `sales`, `scan_usage`, `items` (insert) ni u `profiles.plan`.
  To rade Edge funkcije sa service role ključem, posle provere.
- Serverske env promenljive čitaj preko `env()` iz `apps/landing/src/lib/forms.ts`. Nova promenljiva ide i tamo
  i u `.env.example`.
- Email šalji preko `sendEmail()` iz `src/lib/email.ts`. Greška pri slanju emaila ne sme da obori formu.
- Pre završetka zadatka: `pnpm build` i `pnpm check` moraju da prođu.
