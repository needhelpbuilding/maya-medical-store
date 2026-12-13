-- The UPFSDA order (1 October 2026) asks for the licence holder's name on the
-- public page, next to the drug licence number.
alter table public.pharmacy_profile
  add column if not exists licence_holder text not null default ''
  check (char_length(licence_holder) <= 120);

grant update (licence_holder) on public.pharmacy_profile to authenticated;
