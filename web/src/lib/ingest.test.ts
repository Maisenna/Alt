import { test } from "node:test";
import assert from "node:assert/strict";
import { maskPayload, maskTrack, parseIngest } from "./ingest.ts";
import { hashSiteKey, keyFromAuthHeader, newSiteKey } from "./sitekey.ts";
import { RateLimiter } from "./ratelimit.ts";
import type { Track } from "./types.ts";

const track = (level: Track["level"]): Track => ({
  id: 3, level, reasons: ["cooperative drone 400 m from site"], drone_id: "1581F5FJD239C00DW22E", model: null,
  sensors: ["remote_id"], operator_id: "NOR87astrdge12k8", emergency: false, pos: [400, 0], alt_m: 120, speed_ms: 10,
  pilot: { pos: [1233.4, -812.9], precision_m: 0 }, bearings: [],
});

// Samme form som dronedetect/cloud/uplink.py sender (se tests/test_uplink_doctor.py i rotmappa).
const message = {
  v: 1, sent_at: 1_700_000_008,
  site: { name: "Eksempelstadion", warning_radius_m: 1000, pilot_precision_m: 500, zone: [[133.5, -139.4], [133.5, 145.2]],
    sensors: [{ id: "rid-north", type: "remote_id", pos: [122.4, 0], heading_deg: null, fov_deg: null }] },
  state: { t: 1_700_000_008, tracks: [track("WARNING")], health: [{ id: "rid-north", type: "remote_id", online: true, last_seen_age_s: 1 }] },
  alerts: [{ uid: "3-WARNING-1700000002.000", t: 1_700_000_002, track_id: 3, level: "WARNING", reasons: ["x"], track: track("WARNING") }],
};

test("en melding fra anleggsserveren godtas", () => {
  const r = parseIngest(message);
  assert.ok(r.ok);
  assert.equal(r.value.state?.tracks.length, 1);
  assert.equal(r.value.alerts[0].uid, "3-WARNING-1700000002.000");
});

test("feil form avvises med en forklaring", () => {
  const cases: [unknown, RegExp][] = [
    [null, /JSON-objekt/],
    [{ ...message, v: 2 }, /versjon/],
    [{ ...message, alerts: [{ ...message.alerts[0], level: "PANIC" }] }, /nivå/],
    [{ ...message, state: { ...message.state, tracks: [{ ...track("INFO"), pos: [1e9, 0] }] } }, /tall/],
    [{ ...message, alerts: Array(101).fill(message.alerts[0]) }, /liste/],
    [{ ...message, site: { ...message.site, sensors: [{ ...message.site.sensors[0], type: "laser" }] } }, /sensortype/],
  ];
  for (const [m, re] of cases) {
    const r = parseIngest(m);
    assert.ok(!r.ok, JSON.stringify(m)?.slice(0, 80));
    assert.match(r.error, re);
  }
});

test("pilot og operatør maskeres på serveren uansett hva anlegget sender, unntatt ved alarm", () => {
  const w = maskTrack(track("WARNING"), 500);
  assert.equal(w.operator_id, null);
  assert.deepEqual(w.pilot, { pos: [1000, -1000], precision_m: 500 });
  assert.deepEqual(maskTrack(track("ALERT"), 500), track("ALERT"));
  // Et anlegg kan ikke be om finere maskering enn 500 m.
  assert.equal(maskTrack(track("INFO"), 10).pilot?.precision_m, 500);
  const parsed = parseIngest(message);
  assert.ok(parsed.ok);
  const p = maskPayload(parsed.value);
  assert.equal(p.state?.tracks[0].operator_id, null);
  assert.equal(p.alerts[0].track?.operator_id, null);
});

test("anleggsnøkler", () => {
  const k = newSiteKey();
  assert.match(k, /^dd_live_[A-Za-z0-9_-]{43}$/);
  assert.equal(keyFromAuthHeader(`Bearer ${k}`), k);
  assert.equal(keyFromAuthHeader("Bearer abc"), null);
  assert.equal(keyFromAuthHeader(null), null);
  assert.equal(hashSiteKey("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.match(hashSiteKey(k), /^[0-9a-f]{64}$/);
  assert.notEqual(hashSiteKey(k), hashSiteKey(newSiteKey()));
});

test("grense per nøkkel i et tidsvindu", () => {
  const rl = new RateLimiter(3, 60_000);
  assert.deepEqual([0, 1, 2, 3].map(() => rl.allow("ip", 0)), [true, true, true, false]);
  assert.equal(rl.allow("annen", 0), true);
  assert.equal(rl.allow("ip", 60_000), true);
});
