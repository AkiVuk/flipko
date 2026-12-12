# Flipko – projekat, uputstva i plan

> Radni naziv: **Flipko**. Ime menjaš na jednom mestu: `apps/landing/src/lib/site.ts`
> (polja `name`, `nameGen`, `nameIns`).

---

## 1. Šta je urađeno do sada

### Ideja i tržište
- AI aplikacija za preprodavce na prostoru ex-Yu, po uzoru na ResalePal, ali lokalizovana:
  slikaš predmet → AI ga prepozna → okvirna cena **na domaćem tržištu** (RSD/EUR/KM/MKD) → gotov oglas na našem jeziku.
- Tržišta na startu: svih 6 bivših republika – Srbija, Hrvatska, BiH, Crna Gora, Slovenija i Severna Makedonija.
  Jezici oglasa: srpski, hrvatski, bosanski, crnogorski (`cnr`), slovenački, makedonski (`LANGUAGE_BY_COUNTRY` u `packages/shared`).
- Prednost u odnosu na konkurenciju: **sopstvena baza stvarnih prodajnih cena** (korisnici prijave „prodao za X“).
  Ne skrejpujemo tuđe oglasnike (krši njihove uslove korišćenja).
- Monetizacija: besplatno (N skeniranja/mesec) + PRO pretplata, bez provizije od prodaje.

### Dizajn
- Kompletan dizajn sajta postoji na Claude dizajn platnu (7 stranica + komponente Header, Footer, Phone).
- Vizuelni jezik: papirna pozadina `#F4F3EF`, crna `#121212`, limeta `#C6F432`, naslovi Space Grotesk, tekst Inter,
  tačkasta pozadina u heroima, debele crne ivice i „tvrde“ senke.

### Kod (ovaj repo)
| Deo | Stanje |
|---|---|
| `apps/landing` | ✅ Astro sajt, 7 stranica + 404, forme rade (lista čekanja, kontakt), SEO meta, sitemap, robots, animacije i meki skrol, prikačeno zaglavlje (vidi 8) |
| `packages/shared` | ✅ Zod šeme: lista čekanja, kontakt, **rezultat AI skeniranja**, prijava prodaje |
| `supabase/migrations` | ✅ Tabele: `waitlist`, `contact_messages`, `profiles`, `items`, `sales`, `scan_usage` + RLS; zaključane kolone (`plan` menja samo server); jezici oglasa za svih 6 država |
| `supabase/functions` | ✅ `report-sale` (prijava prodaje sa proverama) · ⏳ `scan` (vidi 6.3) |
| `apps/mobile` | ⏳ Faza 2 (vidi dole) |

---

## 2. Struktura repoa

```
flipko/
├─ apps/
│  ├─ landing/                 Astro + Tailwind v4, deploy na Vercel
│  │  ├─ src/lib/site.ts        ← SVE placeholdere menjaš ovde (cene, firma, email…)
│  │  ├─ src/pages/*.astro      stranice
│  │  ├─ src/pages/api/*.ts     serverske rute (waitlist, contact) → Supabase
│  │  ├─ src/components/        Header, Footer, Logo, Phone (ilustracija ekrana), WaitlistForm, LegalPage
│  │  ├─ src/lib/motion.ts      animacije, meki skrol (Lenis), zaglavlje, skok do forme (vidi 8)
│  │  ├─ src/lib/forms.ts, email.ts, supabase.ts   pomoćnici za /api rute (samo server)
│  │  └─ src/styles/global.css  dizajn tokeni + ponovljive klase (.btn, .card, .faq…) + animacije
│  └─ mobile/                  (faza 2) Expo aplikacija
├─ packages/shared/            Zod šeme i tipovi – koriste ih i sajt i aplikacija
├─ supabase/migrations/        SQL šema baze (init → zaključavanje kolona → jezici)
├─ supabase/functions/         Edge funkcije (Deno): report-sale; sledeća je scan
├─ docs/PROJEKAT.md            ovaj fajl
└─ CLAUDE.md                   kontekst za AI asistenta u VS Code-u
```

---

## 3. Pokretanje lokalno (prvi put)

Potrebno: **Node ≥ 22.23.4** (Astro 7 ne radi na starijim; najlakše aktuelni LTS), **pnpm 10.28.0**, **Git**,
za bazu **Docker** + **Supabase CLI**.

> ⚠️ **pnpm mora biti verzija 10** (projekat je zaključan na `pnpm@10.28.0` u `package.json`).
> Sa `npm i -g pnpm` dobiješ verziju 12, koja u ovom projektu tiho pukne bez poruke o grešci.
>
> ⚠️ **Windows:** za `pnpm build` uključi **Developer Mode** (Win + R → `ms-settings:developers`).
> Bez njega Vercel adapter pada sa `EPERM: operation not permitted, symlink`. `pnpm dev` radi i bez toga.

```bash
# 0) alati (jednom)
npm i -g pnpm@10.28.0

# 1) instalacija
pnpm install

# 2) sajt bez baze (forme će vratiti grešku, sve ostalo radi)
pnpm dev                       # → http://localhost:4321
```

### Sa lokalnom bazom
```bash
brew install supabase/tap/supabase   # macOS
# Windows (PowerShell):
#   irm get.scoop.sh | iex
#   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
#   scoop install supabase
# supabase/config.jsonc već postoji – `supabase init` NE treba ponovo
supabase start                       # podiže lokalni Postgres u Dockeru
supabase db reset                    # primenjuje migracije
```
`supabase start` ispiše `API URL` i `service_role key`. Kopiraj `apps/landing/.env.example` u
`apps/landing/.env` i unesi ih. Restartuj `pnpm dev`, prijavi se na listu i proveri u Supabase Studiju
(`http://localhost:54323`) da je red u tabeli `waitlist`.

### Korisne komande
| Komanda | Šta radi |
|---|---|
| `pnpm dev` | razvojni server sajta |
| `pnpm build` | produkcioni build (proveri pre svakog deploya) |
| `pnpm check` | TypeScript + Astro provera |
| `supabase migration new ime` | nova migracija |
| `supabase db push` | primeni migracije na produkcionu bazu |
| `supabase functions serve` | lokalno pokreće Edge funkcije |
| `supabase functions deploy report-sale` | objavi Edge funkciju |
| `powershell -File apps/landing/scripts/og.ps1 -Name "Ime"` | ponovo napravi `og.png` (npr. posle promene imena) |

---

## 4. Objava (produkcija) – korak po korak

1. **Domen:** kupi domen (proveri i da ime nije zauzeto u regionu / kao žig).
2. **Supabase:** napravi projekat na supabase.com (**region: EU – Frankfurt**).
   ```bash
   supabase login
   supabase link --project-ref <tvoj-ref>
   supabase db push
   ```
3. **GitHub:** projekat još **nije git repozitorijum** – prvo `git init`, prvi commit, pa napravi privatni repo i pushuj kod.
4. **Vercel:** New Project → izaberi repo → **Root Directory: `apps/landing`** (framework Astro se prepozna sam).
   Environment Variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PUBLIC_SITE_URL`,
   a za email i `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_NOTIFY_TO` (vidi `apps/landing/.env.example`).
5. Poveži domen u Vercel → Domains.
6. Ažuriraj `Sitemap:` liniju u `apps/landing/public/robots.txt` na pravi domen.

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` ima pun pristup bazi. Nikad u frontend kod, nikad u git.

---

## 5. Checklista pre objave

**Sadržaj (`apps/landing/src/lib/site.ts`)**
- [ ] Konačno ime (`name`, `nameGen`, `nameIns`)
- [ ] Cene: `freeScansPerMonth`, `proMonthly`, `proYearly`, `yearlySaving`
- [ ] Email adrese, podaci firme (naziv, adresa, MB, PIB)
- [ ] `launchDate`
- [ ] Tvoja priča na `src/pages/o-nama.astro` (traži `TODO`)

**Pravno**
- [ ] Pravnik pregleda `privatnost.astro` i `uslovi.astro`, pa ukloni žutu „NACRT“ traku u `LegalPage.astro`
- [ ] Popuni obrađivače podataka (`legal.processors`)
- [ ] Odluči o analitici; ako koristi kolačiće → dodaj cookie baner

**Tehnika**
- [x] `public/og.png` (1200×630) – napravljena skriptom `scripts/og.ps1`; ponovi je ako menjaš ime
- [ ] Email potvrde prijave: kod je gotov, treba Resend nalog + env promenljive (vidi 6.1)
- [ ] Test na telefonu (iOS Safari + Android Chrome): animacije, zaglavlje koje se sklanja, skok do forme
- [ ] Test sa uključenim „smanji animacije“ (Windows: Podešavanja → Pristupačnost → Vizuelni efekti) – sve mora da se vidi odmah
- [ ] `pnpm build` prolazi bez grešaka

---

## 6. Sledeći koraci

### 6.1 Faza 1b – doterivanje landinga (1–2 slobodna dana)
1. **Resend** (resend.com): verifikuj domen, pa u env dodaj `RESEND_API_KEY`, `EMAIL_FROM`
   (`Flipko <zdravo@tryflipko.com>`, domen potvrđen; DNS zapisi su u Vercel DNS-u) i `CONTACT_NOTIFY_TO` (tvoj email). Kod je već napisan
   (`src/lib/email.ts`): nova prijava na listu dobija „Na listi si“, a ti dobijaš svaku kontakt poruku
   i obaveštenje o svakoj novoj prijavi na listu (email, zemlja, izvor, ukupno na listi).
   Bez ovih promenljivih forme rade normalno, samo se email preskače.
2. **Analitika:** Vercel Web Analytics (`@vercel/analytics`, bez kolačića) je u `layouts/Base.astro`.
   Uključi je u Vercel → projekat → Analytics → Enable; podaci se vide tamo. Lokalno se ništa ne šalje.
3. **Pravi rate-limit:** trenutni je u memoriji (dovoljno za start). Kad krene saobraćaj → Upstash Redis.
4. **Izvoz liste:** Supabase Studio → tabela `waitlist` → Export CSV (za newsletter alat).
5. **Odakle dolaze prijave:** dodaj `?src=` u link koji deliš, npr. `https://www.tryflipko.com/?src=tiktok`
   (radi i `utm_source`). Izvor se pamti za celu posetu (`src/lib/source.ts`) i upisuje u `waitlist.source`
   kao `tiktok/hero` (kampanja / mesto forme). Pregled: Supabase → `waitlist` → grupisanje po `source`.

### 6.2 Faza 2 – mobilna aplikacija (≈ 8–10 nedelja po 12–18 h)

**Stack:** Expo (React Native) + TypeScript + Expo Router + NativeWind + TanStack Query + i18next,
backend Supabase (Auth, Storage, Edge Functions), naplata RevenueCat, greške Sentry, analitika PostHog.

```bash
cd apps
pnpm create expo-app mobile --template tabs   # zatim obriši primer ekrane
cd mobile && pnpm add @supabase/supabase-js @tanstack/react-query @flipko/shared@workspace:* zod
npx expo install expo-camera expo-image-manipulator expo-secure-store
```

| Nedelja | Cilj | Detalji |
|---|---|---|
| 1–2 | Osnova | Supabase Auth (email OTP + Apple/Google), profil (država, jezik), navigacija: Skeniraj / Moji predmeti / Profil |
| 3–4 | **Skeniranje** | kamera → smanji sliku na ~1024 px JPEG → upload u Storage bucket `photos` → Edge funkcija `scan` → prikaz `ScanResult` |
| 5 | Oglas + čuvanje | predmet je već u `items` (upisuje ga `scan`); izmene idu u `listing_title`/`listing_description`, „Kopiraj“ |
| 6 | Prodaje | „Prodato za X“ → `supabase.functions.invoke("report-sale")` (direktan insert u `sales` je zabranjen), pregled zarade po mesecu |
| 7–8 | Zatvorena beta | 30–50 preprodavaca (FB grupe, buvljaci), TestFlight + Google internal testing |
| 9–10 | Naplata i objava | RevenueCat (PRO), ograničenje preko `scan_usage`, App Store / Play objava preko EAS |

### 6.3 Edge funkcija `scan` (srce aplikacije)
Lokacija: `supabase/functions/scan/index.ts` (Deno). Tok:
1. Proveri JWT korisnika → pročitaj `profiles` (država, jezik, plan).
2. Proveri `scan_usage` za tekući mesec; ako je free i preko limita → 402.
3. Uzmi sliku iz Storage-a (signed URL) → pošalji vision modelu (Claude / GPT / Gemini) sa
   sistemskim promptom + **JSON šemom iz `scanResultSchema`** (strukturisani izlaz).
4. Ako u `sales` postoji ≥ 5 prodaja **sa `trusted = true`** iste kategorije+brenda u toj državi u poslednjih
   180 dana → koriguj raspon medijanom tih prodaja i postavi `basis: "ai+prodaje"`.
   (`report-sale` obeležava sa `trusted = false` cene koje su daleko od AI procene.)
5. Validiraj odgovor Zod šemom → upiši u `items` (service role; aplikacija ne sme sama da upisuje predmete)
   → uvećaj `scan_usage` → vrati rezultat.

Jezik oglasa: `profiles.language`, a ako nije podešen → `LANGUAGE_BY_COUNTRY[država]` iz `packages/shared`
(sr, hr, bs, cnr = crnogorski, sl, mk).

Skica sistemskog prompta:
```
Ti si procenjivač polovnih predmeta za tržište {država}. Valuta: {valuta}. Jezik oglasa: {jezik}.
Sa fotografije prepoznaj predmet, brend, model, stanje. Ako nešto ne vidiš, stavi to u "missing".
Daj REALAN raspon cene za koji se ovakav polovan predmet prodaje na domaćim oglasnicima
(ne nova cena, ne cena u SAD). Ako nisi siguran, smanji "confidence".
Za antikvitete, nakit, umetnine i oružje dodaj upozorenje u "warnings".
Vrati isključivo JSON po zadatoj šemi.
```
**Izmeri cenu po skeniranju** na prvih 100 testova (veličina slike + model) – od toga zavisi
koliko besplatnih skeniranja smeš da daš i cena PRO plana.

### 6.4 Bezbednost baze (već urađeno u migracijama `..._lock_plan_and_sales.sql` i `..._all_languages.sql`)
- RLS određuje **koje redove** korisnik vidi, a GRANT/REVOKE **koje kolone** sme da menja.
- `profiles`: korisnik menja samo `country` i `language`. `plan` menja samo server (RevenueCat webhook).
- `items`: upisuje samo `scan`; korisnik menja `title`, `listing_title`, `listing_description`, `status`, `bought_price`.
- `sales` i `scan_usage`: korisnik samo čita svoje; upisuju Edge funkcije.
- `report-sale` uvozi šeme direktno iz `packages/shared`. Ako `supabase functions deploy` prijavi da ne može da
  nađe taj fajl, kopiraj šeme u `supabase/functions/_shared/` i promeni import.

### 6.5 Rast (paralelno sa razvojem)
- Kratki flip videi (TikTok / Reels): „kupio za 300 din → aplikacija kaže 4.000 → prodao za 3.500“.
- FB grupe za preprodaju i vintage, saradnja sa 2–3 lokalna thrift influensera (besplatan PRO).
- Cilj pre gradnje cele aplikacije: **par stotina emailova na listi** = signal da vredi.

---

## 7. Kako raditi sa AI asistentom u VS Code-u

- `CLAUDE.md` u korenu repoa daje asistentu kontekst (stack, pravila, gde je šta). Ažuriraj ga kad promeniš arhitekturu.
- Dobri zadaci su mali i jasni: „Dodaj Resend email potvrdu u `api/waitlist.ts`, ključ iz env `RESEND_API_KEY`.“
- Posle svake veće izmene: `pnpm build` i `pnpm check`.
- Novu tabelu uvek kao migraciju (`supabase migration new …`), nikad ručno u produkciji.
- Svaki novi oblik podataka → prvo Zod šema u `packages/shared`, pa kod.

---

## 8. Animacije, dugmad i skrol (sajt)

Sve se pokreće jednom za ceo sajt iz `layouts/Base.astro` (`initMotion()` iz `src/lib/motion.ts`).

| Šta | Kako se koristi |
|---|---|
| Pojavljivanje pri skrolu | `data-reveal="up"` (ili `left`, `right`, `scale`, `phone`) + kašnjenje `style="--d:150ms"` |
| Animacije u telefonima | `Phone` unutar elementa sa `data-reveal` sam animira skeniranje, kvačice, traku sigurnosti; van toga je statičan |
| Meki skrol | Lenis, automatski na svim stranicama |
| Traka napretka | limeta traka na vrhu, automatski |
| Zaglavlje | prikačeno na vrhu; na telefonu se sklanja pri skrolu nadole, vraća pri skrolu nagore (ne dok je meni otvoren) |
| Mobilni meni | ispod 768 px: logo + „Prijavi se“ + hamburger (`data-menu-toggle`); meni se otvara ispod, zatvara se izborom stavke ili Escape; bez JS-a meni je uvek vidljiv |
| Korak sa više ekrana | `data-scrolly` blok (Kako radi, korak 01): pojavi se odmah; na ekranima ≥ 1100 px (telefoni se smanje prema visini prozora) kartica se prikači: tekst i prvi telefon su odmah tu, a sledeći telefon (`data-scrolly-item`) se pojavi pored dok skroluješ, uz oznake koraka (`data-scrolly-label`) i traku (`data-scrolly-bar`); na manjim ekranima svi telefoni jedan do drugog |
| Skok do forme | sekcija `data-anchor-form`, okvir `data-anchor-box`, element koji zasvetli `data-anchor-flash` (`#lista`, `#kontakt`) |
| Dugme | `.btn` + `.btn-dark` / `.btn-outline` / `.btn-lime`; ivica, tvrda senka i strelica |
| Dugme bez senke | `.btn-flat` – **sva dugmad za prijavu i „Pošalji poruku“** |
| Dugme bez strelice | `.btn-noarrow` (npr. „Nazad na početnu“) |
| Link sa strelicom | `.link-arrow` („Sva pitanja“, „Detaljno objašnjenje“) |
| Kartica koja se podiže | `.lift` |
| FAQ | `<details class="faq">` – +/× ikonica i glatko otvaranje |

Responsive (proveravano na 320, 375, 430, 768, 1280 px – ništa ne izlazi van ekrana, dodirne površine ≥ 44 px):
- Ilustracije telefona (`.phone`) su ispod 640 px smanjene na 80 %.
- Kartice: `p-6 sm:p-9` (manje unutrašnje margine na telefonu); sekcije: manji vertikalni razmaci ispod `md`.
- Mreže: `grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))]` – `min(…,100%)` je obavezan, inače puca na 320 px.
- Hero telefoni su ispod 1024 px centrirani ispod teksta.

Pravila:
- Ako je u sistemu uključeno **„smanji animacije“**, nema pokreta ni mekog skrola i sve se odmah vidi.
- Bez JavaScripta sve je vidljivo (elementi se sakrivaju samo pod klasom `.js`, koju postavlja `Base.astro`).
- Meni u zaglavlju i „Mesečno / Godišnje“ se **ne podvlače** na hover; linkovi u tekstu su podvučeni.
- Prelaz između stranica (fade) i glatko otvaranje FAQ rade u Chrome, Edge i Safari; ostali browseri rade normalno, bez efekta.
