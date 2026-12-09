import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  advance, alertsUntil, bearingEnd, countByLevel, frameAt, highestLevel, nextAlertAfter, sortTracks, toSvg, trailFor,
} from "./replay.ts";
import type { Scenario, Track } from "./types.ts";

const real: Scenario = JSON.parse(readFileSync(new URL("../content/scenario.json", import.meta.url), "utf8"));

function track(id: number, level: Track["level"], pos: [number, number] | null = null): Track {
  return { id, level, reasons: [], drone_id: null, model: null, sensors: ["vision"], operator_id: null,
    emergency: false, pos, alt_m: null, speed_ms: null, pilot: null, bearings: [] };
}
const mini: Scenario = {
  version: 1, generated_by: "test", duration_s: 3,
  site: { name: "x", warning_radius_m: 1000, pilot_precision_m: 500, zone: [[0, 0], [1, 0], [0, 1]], sensors: [] },
  contacts: {},
  alerts: [ { t: 1.5, track_id: 1, level: "WARNING", reasons: [] }, { t: 2.2, track_id: 1, level: "ALERT", reasons: [] } ],
  frames: [
    { t: 0, tracks: [] },
    { t: 1, tracks: [track(1, "INFO", [10, 0])] },
    { t: 2, tracks: [track(1, "WARNING", [20, 0]), track(2, "ALERT")] },
    { t: 3, tracks: [track(1, "ALERT", [30, 0])] },
  ],
};

test("frameAt runder ned og holder seg innenfor tidslinjen", () => {
  assert.equal(frameAt(mini, 1.9).t, 1);
  assert.equal(frameAt(mini, -5).t, 0);
  assert.equal(frameAt(mini, 99).t, 3);
});

test("trailFor gir posisjonene til ett spor, eldst først", () => {
  assert.deepEqual(trailFor(mini, 1, 3), [[10, 0], [20, 0], [30, 0]]);
  assert.deepEqual(trailFor(mini, 1, 3, 1), [[20, 0], [30, 0]]);
  assert.deepEqual(trailFor(mini, 2, 3), []);
});

test("varsler fram til t, nyeste først, og neste varsel", () => {
  assert.deepEqual(alertsUntil(mini, 2).map((a) => a.level), ["WARNING"]);
  assert.deepEqual(alertsUntil(mini, 3).map((a) => a.level), ["ALERT", "WARNING"]);
  assert.equal(nextAlertAfter(mini, 0)?.t, 1.5);
  assert.equal(nextAlertAfter(mini, 1.5)?.t, 2.2);
  assert.equal(nextAlertAfter(mini, 2.2), null);
});

test("telling, høyeste nivå og sortering", () => {
  const f = frameAt(mini, 2);
  assert.deepEqual(countByLevel(f), { NONE: 0, INFO: 0, WARNING: 1, ALERT: 1 });
  assert.equal(highestLevel(f), "ALERT");
  assert.equal(highestLevel(frameAt(mini, 0)), "NONE");
  assert.deepEqual(sortTracks(f).map((x) => x.id), [2, 1]);
});

test("avspilling stopper ved slutten", () => {
  assert.equal(advance(10, 0.5, 4, 300), 12);
  assert.equal(advance(299, 1, 16, 300), 300);
});

test("kartgeometri: nord er opp, peiling måles med klokka fra nord", () => {
  assert.deepEqual(toSvg([100, 50]), [50, -100]);
  const [n, e] = bearingEnd([0, 0], 90, 100);
  assert.ok(Math.abs(n) < 1e-9 && Math.abs(e - 100) < 1e-9);
  const [n2, e2] = bearingEnd([0, 0], 180, 10);
  assert.ok(Math.abs(n2 + 10) < 1e-9 && Math.abs(e2) < 1e-9);
});

test("det ekte scenariet: varslene i lista finnes også som nivå i bildene", () => {
  for (const a of real.alerts) {
    const f = frameAt(real, Math.ceil(a.t));
    const tr = f.tracks.find((x) => x.id === a.track_id);
    assert.ok(tr, `spor ${a.track_id} mangler ved t=${Math.ceil(a.t)}`);
  }
});

test("forsidens stillbilder finner alarmene i det ekte scenariet", async () => {
  const { keyMoments } = await import("./scenarioMoments.ts");
  const m = keyMoments(real);
  assert.ok(m.zoneAlarm !== null && frameAt(real, m.zoneAlarm).tracks.some((x) => x.level === "ALERT"));
  assert.ok(m.cameraAlarm !== null && frameAt(real, m.cameraAlarm).tracks.some((x) => x.level === "ALERT"));
});
