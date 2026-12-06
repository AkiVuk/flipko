# Flipko

AI pomoćnik za preprodavce u regionu: slikaj → saznaj koliko vredi kod nas → prodaj.

Treba: **Node ≥ 22.23.4** i **pnpm 10** (`npm i -g pnpm@10.28.0` – pnpm 12 ne radi sa ovim projektom).

```bash
pnpm install
pnpm dev        # sajt na http://localhost:4321
```

📘 **Sve ostalo – šta je urađeno, pokretanje baze, objava na Vercel, checklista i plan za mobilnu aplikaciju:**
[`docs/PROJEKAT.md`](docs/PROJEKAT.md)

| Folder | Šta je |
|---|---|
| `apps/landing` | Astro sajt (landing + pravne stranice + forme) |
| `apps/mobile` | Expo aplikacija (faza 2) |
| `packages/shared` | Zod šeme i tipovi |
| `supabase` | migracije baze i Edge funkcije |
