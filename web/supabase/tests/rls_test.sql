-- Checks RLS, grants and public.ingest. Every failed check raises an exception.
\set ON_ERROR_STOP on
set client_min_messages = warning;

-- Test data, as the owner (like the service role).
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1', 'a@example.test'),
                              ('00000000-0000-0000-0000-0000000000b1', 'b@example.test');
insert into public.sites (id, name) values ('10000000-0000-0000-0000-00000000000a', 'Anlegg A'),
                                           ('10000000-0000-0000-0000-00000000000b', 'Anlegg B');
insert into public.site_members values ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1'),
                                       ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1');
insert into public.site_keys (site_id, key_hash, label)
  values ('10000000-0000-0000-0000-00000000000a', repeat('a', 64), 'test');

set role service_role;
do $$
declare r jsonb;
begin
  r := public.ingest(repeat('f', 64), null, '{"t": 1, "tracks": []}', '[]');
  assert r = '{"ok": false}', 'unknown key must be refused: ' || r;

  r := public.ingest(repeat('a', 64), '{"name": "A"}', null, null);
  assert (r ->> 'ok')::boolean, 'geometry-only message';
  assert (select frame from public.live_state) = '{"t": null, "tracks": []}', 'empty frame, not null tracks';

  r := public.ingest(repeat('a', 64), null,
        '{"t": 1700000000, "tracks": [{"id": 1, "level": "ALERT"}], "health": [{"id": "rid", "online": true}]}',
        '[{"uid": "1-ALERT-1700000000.000", "t": 1700000000, "track_id": 1, "level": "ALERT", "reasons": ["x"]},
          {"uid": "1-ALERT-1700000000.000", "t": 1700000000, "track_id": 1, "level": "ALERT", "reasons": ["x"]}]');
  assert (r ->> 'alerts_accepted')::int = 1, 'duplicate uid in one message stored once: ' || r;
  r := public.ingest(repeat('a', 64), null, '{"t": 1700000002, "tracks": []}',
        '[{"uid": "1-ALERT-1700000000.000", "t": 1700000000, "track_id": 1, "level": "ALERT", "reasons": ["x"]}]');
  assert (r ->> 'alerts_accepted')::int = 0, 'resent alert ignored';
  assert (select geometry ->> 'name' from public.live_state) = 'A', 'geometry kept when not resent';
  assert (select frame ->> 't' from public.live_state) = '1700000002', 'frame updated';
  assert (select last_used_at is not null from public.site_keys), 'key use recorded';
end $$;
reset role;

update public.site_keys set revoked_at = now();
set role service_role;
do $$ begin
  assert public.ingest(repeat('a', 64), null, '{"t": 1, "tracks": []}', '[]') = '{"ok": false}', 'revoked key refused';
end $$;
reset role;
update public.site_keys set revoked_at = null;

-- Customer A, logged in.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  assert (select count(*) from public.sites) = 1, 'A sees only own site';
  assert (select name from public.sites) = 'Anlegg A', 'A sees site A';
  assert (select count(*) from public.live_state) = 1, 'A sees own live state';
  assert (select count(*) from public.alerts) = 1, 'A sees own alerts';
  assert (select count(*) from public.site_members) = 1, 'A sees own membership only';
end $$;
-- Customer B sees nothing of A.
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
do $$ begin
  assert (select count(*) from public.live_state) = 0, 'B must not see A live state';
  assert (select count(*) from public.alerts) = 0, 'B must not see A alerts';
end $$;

-- Things a logged-in user must not be able to do at all.
do $$
declare stmt text;
begin
  foreach stmt in array array[
    'select * from public.site_keys',
    'select * from public.quote_requests',
    $q$insert into public.quote_requests (package, name, organisation, email, privacy_version) values ('skole','Ab','Org','a@b.no','1')$q$,
    $q$insert into public.alerts (site_id, uid, t, track_id, level) values ('10000000-0000-0000-0000-00000000000b','x',now(),1,'ALERT')$q$,
    $q$update public.live_state set health = '[]'$q$,
    $q$delete from public.alerts$q$,
    $q$select public.ingest(repeat('a', 64), null, null, null)$q$
  ] loop
    begin
      execute stmt;
      raise exception 'should have been refused: %', stmt;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset request.jwt.claim.sub;
reset role;

-- Anonymous visitors cannot read anything.
set role anon;
do $$
declare stmt text;
begin
  foreach stmt in array array['select * from public.sites', 'select * from public.live_state',
                              'select * from public.alerts', 'select * from public.quote_requests'] loop
    begin
      execute stmt;
      raise exception 'anon should have been refused: %', stmt;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;

do $$ begin
  assert (select count(*) from cron.job) = 2, 'two retention jobs';
  assert exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'live_state');
  assert (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity) = 0, 'RLS on every table';
end $$;
\echo ALL MIGRATION CHECKS PASSED
