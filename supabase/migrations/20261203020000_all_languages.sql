-- Svih 6 bivših jugoslovenskih republika ima jezik oglasa na svom jeziku.
-- Države (RS, HR, BA, ME, SI, MK) su već bile u šemi; ovde se proširuju samo jezici:
-- + crnogorski (cnr, ISO 639-3), slovenački (sl), makedonski (mk). Isto kao LANGUAGES u packages/shared.
-- GRANT/REVOKE: bez promene – korisnik i dalje sme da menja samo profiles.country i profiles.language.

alter table public.profiles drop constraint profiles_language_check;
alter table public.profiles add constraint profiles_language_check
  check (language in ('sr','hr','bs','cnr','sl','mk'));
