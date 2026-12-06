-- Flipko – početna šema
-- Pokretanje: `supabase db reset` (lokalno) ili `supabase db push` (produkcija).
-- RLS je uključen svuda. Landing piše preko service role ključa iz server API rute,
-- zato javne (anon) politike za waitlist i kontakt NE postoje – niko ne može da čita listu iz browsera.

create extension if not exists citext;

-- ============ LANDING ============

create table public.waitlist (
  id          uuid primary key default gen_random_uuid(),
  email       citext not null unique,
  country     text check (country in ('RS','HR','BA','ME','SI','MK')),
  source      text,
  created_at  timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);
alter table public.waitlist enable row level security;

create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       citext not null,
  topic       text not null,
  message     text not null check (char_length(message) <= 5000),
  created_at  timestamptz not null default now(),
  handled_at  timestamptz
);
alter table public.contact_messages enable row level security;

-- ============ APLIKACIJA (osnova – koristi se u fazi 2) ============

-- Profil korisnika (1:1 sa auth.users)
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  country     text not null default 'RS' check (country in ('RS','HR','BA','ME','SI','MK')),
  language    text not null default 'sr' check (language in ('sr','hr','bs')),
  plan        text not null default 'free' check (plan in ('free','pro')),
  created_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profil: čitam svoj"  on public.profiles for select using (auth.uid() = id);
create policy "profil: menjam svoj" on public.profiles for update using (auth.uid() = id);

-- Automatski napravi profil pri registraciji
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Skenirani / sačuvani predmeti
create table public.items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  photo_path  text,                         -- putanja u Storage bucketu "photos"
  title       text not null,
  category    text not null,
  brand       text,
  condition   text,
  scan        jsonb not null,               -- ceo ScanResult (packages/shared)
  status      text not null default 'saved' check (status in ('saved','listed','sold')),
  bought_price numeric,
  created_at  timestamptz not null default now()
);
alter table public.items enable row level security;
create policy "predmeti: sve nad svojim" on public.items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index items_user_idx on public.items (user_id, created_at desc);

-- Prijavljene prodaje – TVOJA BAZA CENA (najvredniji podatak u projektu)
create table public.sales (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid references public.items(id) on delete set null,
  user_id     uuid references auth.users(id) on delete set null,  -- posle brisanja naloga ostaje anonimno
  category    text not null,
  brand       text,
  condition   text,
  country     text not null check (country in ('RS','HR','BA','ME','SI','MK')),
  currency    text not null check (currency in ('RSD','EUR','BAM','MKD')),
  sold_price  numeric not null check (sold_price > 0),
  platform    text,
  sold_at     timestamptz not null default now()
);
alter table public.sales enable row level security;
create policy "prodaje: vidim svoje"  on public.sales for select using (auth.uid() = user_id);
create policy "prodaje: dodajem svoje" on public.sales for insert with check (auth.uid() = user_id);
create index sales_lookup_idx on public.sales (country, category, brand, sold_at desc);

-- Brojač skeniranja po mesecu (za ograničenje besplatnog plana; piše ga samo Edge funkcija)
create table public.scan_usage (
  user_id     uuid not null references auth.users(id) on delete cascade,
  month       date not null,
  count       int not null default 0,
  primary key (user_id, month)
);
alter table public.scan_usage enable row level security;
create policy "skeniranja: vidim svoja" on public.scan_usage for select using (auth.uid() = user_id);
