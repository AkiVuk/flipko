-- Zaključavanje kolona koje korisnik ne sme sam da menja + zaštita baze cena.
--
-- RLS kaže KOJE redove korisnik vidi/menja, ali ne i KOJE kolone. Zato ovde dodatno
-- sužavamo prava (GRANT/REVOKE) za uloge `anon` i `authenticated`.
-- Service role (Edge funkcije, webhookovi) zaobilazi ova ograničenja.

-- ============ PROFILES ============
-- Korisnik je ranije mogao da uradi `update profiles set plan = 'pro'` i zaobiđe naplatu.
-- Sad sme da menja samo državu i jezik; `plan` menja isključivo server (RevenueCat webhook).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (country, language) on public.profiles to authenticated;

-- ============ ITEMS ============
-- Predmet upisuje Edge funkcija `scan` (posle provere limita), ne aplikacija direktno.
-- Inače bi korisnik mogao da ubaci izmišljen `scan` i preko njega lažnu prodaju.
-- AI rezultat (`scan`) ostaje netaknut; korisnikove izmene oglasa idu u posebne kolone.
alter table public.items
  add column listing_title       text check (char_length(listing_title) <= 80),
  add column listing_description text check (char_length(listing_description) <= 2000);

revoke insert, update on public.items from anon, authenticated;
grant update (title, listing_title, listing_description, status, bought_price) on public.items to authenticated;
-- select i delete nad svojim redovima i dalje važe kroz politiku "predmeti: sve nad svojim".

-- ============ SALES ============
-- Prodaje se prijavljuju SAMO preko Edge funkcije `report-sale`, koja proverava da je predmet
-- korisnikov, da valuta odgovara državi, ograničava broj prijava i obeležava sumnjive cene.
drop policy "prodaje: dodajem svoje" on public.sales;
revoke insert, update, delete on public.sales from anon, authenticated;

-- Sumnjive prijave (cena daleko od AI procene) čuvamo, ali ih ne koristimo za procene.
alter table public.sales add column trusted boolean not null default true;

drop index public.sales_lookup_idx;
create index sales_lookup_idx on public.sales (country, category, brand, sold_at desc) where trusted;
create index sales_user_idx on public.sales (user_id, sold_at desc);

-- Jedna prodaja po predmetu
create unique index sales_item_unique on public.sales (item_id) where item_id is not null;

-- ============ SCAN_USAGE ============
-- Piše ga samo Edge funkcija; korisnik samo čita (politika već postoji).
revoke insert, update, delete on public.scan_usage from anon, authenticated;
