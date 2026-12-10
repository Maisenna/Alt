#!/usr/bin/env bash
# Applies supabase/migrations to a throwaway local Postgres and runs supabase/tests/rls_test.sql.
# Needs PostgreSQL 15+ server binaries (initdb, pg_ctl). pg_cron is replaced by a stub.
set -euo pipefail
cd "$(dirname "$0")/.."
BIN=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
DIR=$(mktemp -d)
RUN=""
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; RUN="runuser -u postgres --"; fi
cleanup() { $RUN "$BIN/pg_ctl" -D "$DIR/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT
$RUN "$BIN/initdb" -D "$DIR/db" -U postgres >/dev/null
$RUN "$BIN/pg_ctl" -D "$DIR/db" -o "-k $DIR -p 54329 -c listen_addresses=''" -l "$DIR/log" start >/dev/null
PSQL=(psql -h "$DIR" -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do
  sed 's/^create extension if not exists pg_cron.*$/-- pg_cron: stubbed for local tests/' "$f" | "${PSQL[@]}"
done
"${PSQL[@]}" -f supabase/tests/rls_test.sql
