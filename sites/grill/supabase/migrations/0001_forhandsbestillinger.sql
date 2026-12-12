-- Forhåndsbestillinger fra landingssiden.
-- RLS er på og det finnes ingen policyer: bare serveren (service role i /api/forhandsbestilling) kan lese og skrive.

create table public.forhandsbestillinger (
  id uuid primary key default gen_random_uuid(),
  navn text not null check (char_length(navn) between 2 and 80),
  epost text not null check (char_length(epost) <= 254),
  postnummer text check (postnummer ~ '^\d{4}$'),
  melding text check (char_length(melding) <= 500),
  samtykke_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create unique index forhandsbestillinger_epost_key on public.forhandsbestillinger (lower(epost));

alter table public.forhandsbestillinger enable row level security;
