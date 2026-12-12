-- Venteliste fra landingssiden.
-- RLS er på og det finnes ingen policyer: bare serveren (service role i /api/venteliste) kan lese og skrive.

create table public.venteliste (
  id uuid primary key default gen_random_uuid(),
  epost text not null check (char_length(epost) <= 254),
  rolle text not null check (rolle in ('guide', 'investor')),
  samtykke_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create unique index venteliste_epost_key on public.venteliste (lower(epost));

alter table public.venteliste enable row level security;
