import { test } from "node:test";
import assert from "node:assert/strict";
import { connection, frameFromRow, liveScenario, offlineSensors, pushFrame, STALE_AFTER_S } from "./live.ts";
import { frameAt, trailFor } from "./replay.ts";
import type { LiveFrame } from "./ingest.ts";

const f = (t: number, n = 0): LiveFrame => ({
  t,
  tracks: [{ id: 1, level: "WARNING", reasons: [], drone_id: null, model: null, sensors: ["remote_id"], operator_id: null,
    emergency: false, pos: [n, 0], alt_m: null, speed_ms: null, pilot: null, bearings: [] }],
  health: [],
});

test("«ingen kontakt» når anlegget har vært stille for lenge", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  assert.equal(connection(null, now), "venter");
  assert.equal(connection("2026-12-10T11:59:50Z", now), "live");
  assert.equal(connection(new Date(now - (STALE_AFTER_S + 1) * 1000).toISOString(), now), "ingen-kontakt");
});

test("historikken holder rekkefølge og lengde", () => {
  let h: LiveFrame[] = [];
  for (let i = 0; i < 70; i++) h = pushFrame(h, f(1000 + i * 2, i));
  assert.equal(h.length, 60);
  assert.equal(pushFrame(h, f(10)).length, 60, "eldre tilstand ignoreres");
  assert.equal(pushFrame(h, f(h[h.length - 1].t, 999)).at(-1)?.tracks[0].pos?.[0], 999, "samme tid erstatter");
});

test("live-historikken blir et scenario som kartet kan tegne", () => {
  const geo = { name: "A", warning_radius_m: 1000, pilot_precision_m: 500, zone: [], sensors: [] };
  const h = [f(1000, 10), f(1002, 20), f(1004, 30)];
  const s = liveScenario(geo, h, [{ uid: "u", t: new Date(1002_000).toISOString(), track_id: 1, level: "WARNING", reasons: ["x"] }]);
  assert.equal(frameAt(s, s.duration_s).tracks[0].pos?.[0], 30);
  assert.deepEqual(trailFor(s, 1, s.duration_s).map((p) => p[0]), [10, 20, 30]);
  assert.equal(s.alerts[0].t, 2);
  assert.equal(liveScenario(geo, [], []).frames.length, 1, "tomt kart før første melding");
});

test("rader fra databasen", () => {
  assert.equal(frameFromRow({ site_id: "x", updated_at: "", geometry: null, frame: { t: null, tracks: [] }, health: [] }), null);
  const h = [{ id: "a", type: "vision" as const, online: false, last_seen_age_s: 90 }, { id: "b", type: "remote_id" as const, online: true, last_seen_age_s: 1 }];
  assert.deepEqual(offlineSensors(h).map((x) => x.id), ["a"]);
});
