import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RESULTS } from "../content/results.ts";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../../../docs/results/${f}`, import.meta.url), "utf8"));
const byId = (id: string) => RESULTS.find((r) => r.id === id)!;

test("Remote ID-alarmtiden på siden er den som er målt", () => {
  const a = load("end_to_end.json").A_cooperative;
  assert.equal(a.loss_0pct.alert_latency_s.max, 0);
  assert.equal(a.loss_30pct.alert_latency_s.max, 4);
  assert.equal(a.loss_0pct.missed_alerts + a.loss_30pct.missed_alerts, 0);
  assert.equal(a.loss_0pct.flights, 24);
  assert.ok(a.loss_0pct.pass && a.loss_30pct.pass);
  assert.equal(byId("rid-latency").number, `≤ ${a.loss_30pct.alert_latency_s.max} s`);
});

test("mikrofontallene på siden er de som er målt", () => {
  const c = load("end_to_end.json").C_drone_free_stream;
  assert.equal(byId("mic-false").number, `${Math.round(c.acoustic_only.warnings_per_hour)} per time`);
  assert.equal(c.acoustic_only.alerts, 0);
  assert.ok(byId("mic-false").text.includes(`${c.timeline_hours.toFixed(1).replace(".", ",")} timer`));
  const cv = load("acoustic.json").halmstad_cv_hgb_gated;
  assert.equal(byId("mic-detect").number, cv.drone_clips_detected.replace("/", " av "));
});

test("Remote ID-referansetesten bruker 500 meldinger", () => {
  const lines = readFileSync(new URL("../../../tests/vectors/odid_beacon_vectors.jsonl", import.meta.url), "utf8").trim().split("\n");
  assert.equal(byId("rid-decode").number, `${lines.length} av ${lines.length}`);
});
