-- droned: tilbudsforespørsler, anlegg, live-tilstand og varsler.
-- RLS er på for alle tabeller fra første migrasjon. Bare serveren (service role) skriver.
-- Innloggede kunder kan bare lese data for anlegg de er medlem av.

create schema if not exists private;

-- ---------- Tilbudsforespørsler (skjemaet på /pakker) ----------
create table public.quote_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  package text not null check (package in ('skole', 'hovedkontor', 'stadion', 'usikker')),
  name text not null check (char_length(name) between 2 and 100),
  organisation text not null check (char_length(organisation) between 2 and 150),
  email text not null check (char_length(email) <= 200 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  phone text check (char_length(phone) <= 30),
  place text check (char_length(place) <= 150),
  message text check (char_length(message) <= 2000),
  privacy_version text not null check (char_length(privacy_version) <= 20)
);
alter table public.quote_requests enable row level security;
-- Ingen policyer: anon og innloggede kan verken lese eller skrive. API-ruten bruker service role.

-- ---------- Anlegg og hvem som har tilgang ----------
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.site_members (
  site_id uuid not null references public.sites (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (site_id, user_id)
);
create index site_members_user_id_idx on public.site_members (user_id);

-- Nøkkelen anleggsserveren sender (DD_SITE_KEY). Bare SHA-256 av nøkkelen lagres.
create table public.site_keys (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.sites (id) on delete cascade,
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  label text check (char_length(label) <= 80),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index site_keys_site_id_idx on public.site_keys (site_id);

-- Siste tilstand per anlegg: kartet kunden ser. Overskrives hvert par sekunder.
create table public.live_state (
  site_id uuid primary key references public.sites (id) on delete cascade,
  updated_at timestamptz not null default now(),
  geometry jsonb,
  frame jsonb not null default '{"t": null, "tracks": []}',
  health jsonb not null default '[]'
);

-- Varsellogg. Slettes etter 30 dager (se cron-jobben nederst).
create table public.alerts (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.sites (id) on delete cascade,
  uid text not null check (char_length(uid) <= 80),
  t timestamptz not null,
  track_id integer not null,
  level text not null check (level in ('INFO', 'WARNING', 'ALERT')),
  reasons jsonb not null default '[]',
  track jsonb,
  received_at timestamptz not null default now(),
  unique (site_id, uid)
);
create index alerts_site_id_t_idx on public.alerts (site_id, t desc);
create index alerts_t_idx on public.alerts (t);

alter table public.sites enable row level security;
alter table public.site_members enable row level security;
alter table public.site_keys enable row level security;
alter table public.live_state enable row level security;
alter table public.alerts enable row level security;

-- Anleggene til innlogget bruker. Kjøres én gang per spørring, ikke per rad.
create function private.my_site_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select site_id from public.site_members where user_id = (select auth.uid());
$$;
revoke all on function private.my_site_ids() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.my_site_ids() to authenticated;

create policy "medlemmer leser eget anlegg" on public.sites
  for select to authenticated using (id in (select private.my_site_ids()));
create policy "brukere ser egne medlemskap" on public.site_members
  for select to authenticated using (user_id = (select auth.uid()));
create policy "medlemmer leser live-tilstand" on public.live_state
  for select to authenticated using (site_id in (select private.my_site_ids()));
create policy "medlemmer leser varsler" on public.alerts
  for select to authenticated using (site_id in (select private.my_site_ids()));
-- site_keys og quote_requests har ingen policyer: bare service role.

revoke all on public.quote_requests, public.site_keys from anon, authenticated;
revoke insert, update, delete, truncate on public.sites, public.site_members, public.live_state, public.alerts
  from anon, authenticated;
revoke all on public.sites, public.site_members, public.live_state, public.alerts from anon;

-- ---------- Mottak fra anleggsserveren ----------
-- Kalles av /api/ingest med service role etter at nettsiden har sjekket og maskert innholdet.
create function public.ingest(p_key_hash text, p_site jsonb, p_state jsonb, p_alerts jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_site uuid;
  v_n integer := 0;
begin
  select site_id into v_site
  from public.site_keys
  where key_hash = p_key_hash and revoked_at is null;
  if v_site is null then
    return jsonb_build_object('ok', false);
  end if;

  update public.site_keys set last_used_at = now() where key_hash = p_key_hash;

  if p_state is not null or p_site is not null then
    insert into public.live_state as ls (site_id, updated_at, geometry, frame, health)
    values (
      v_site,
      now(),
      p_site,
      case when p_state is null then '{"t": null, "tracks": []}'::jsonb
           else jsonb_build_object('t', p_state -> 't', 'tracks', coalesce(p_state -> 'tracks', '[]')) end,
      coalesce(p_state -> 'health', '[]')
    )
    on conflict (site_id) do update set
      updated_at = case when p_state is null then ls.updated_at else now() end,
      geometry = coalesce(excluded.geometry, ls.geometry),
      frame = case when p_state is null then ls.frame else excluded.frame end,
      health = case when p_state is null then ls.health else excluded.health end;
  end if;

  with ins as (
    insert into public.alerts (site_id, uid, t, track_id, level, reasons, track)
    select v_site, a ->> 'uid', to_timestamp((a ->> 't')::double precision), (a ->> 'track_id')::integer,
           a ->> 'level', coalesce(a -> 'reasons', '[]'), a -> 'track'
    from jsonb_array_elements(coalesce(p_alerts, '[]')) as a
    on conflict (site_id, uid) do nothing
    returning 1
  )
  select count(*) into v_n from ins;

  return jsonb_build_object('ok', true, 'site_id', v_site, 'alerts_accepted', v_n);
end;
$$;
revoke all on function public.ingest(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.ingest(text, jsonb, jsonb, jsonb) to service_role;

-- ---------- Sanntid til dashbordet (RLS gjelder også her) ----------
alter publication supabase_realtime add table public.live_state, public.alerts;

-- ---------- Sletting ----------
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('droned-slett-varsler', '17 3 * * *',
  $$delete from public.alerts where t < now() - interval '30 days'$$);
-- [VELG] Hvor lenge tilbudsforespørsler lagres. Forslag: 12 måneder. Endres i en ny migrasjon.
select cron.schedule('droned-slett-tilbud', '23 3 * * *',
  $$delete from public.quote_requests where created_at < now() - interval '12 months'$$);
