import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { distance, levelLabel, mmss, reasonNo, sensorLabel } from "./format.ts";
import type { Scenario } from "./types.ts";

test("nivå og sensorer på bokmål", () => {
  assert.equal(levelLabel("ALERT"), "Alarm");
  assert.equal(levelLabel("WARNING"), "Advarsel");
  assert.equal(sensorLabel("vision"), "Kamera");
  assert.equal(sensorLabel("ukjent"), "ukjent");
});

test("tid og avstand", () => {
  assert.equal(mmss(0), "0:00");
  assert.equal(mmss(181.7), "3:01");
  assert.equal(distance(992), "992 m");
  assert.equal(distance(1500), "1,5 km");
});

test("begrunnelser oversettes, også med tall", () => {
  assert.equal(reasonNo("cooperative drone 992 m from site"), "Drone med Remote ID 992 m fra anlegget");
  assert.equal(reasonNo("camera track sustained >= 3 s"), "Kameraet har fulgt dronen i minst 3 sekunder");
  assert.equal(reasonNo("independent sensors agree: acoustic, vision"), "Uavhengige sensorer er enige: mikrofon, kamera");
  assert.equal(reasonNo("noe nytt"), "noe nytt");
});

test("alle begrunnelser i det ekte scenariet har en norsk oversettelse", () => {
  const s: Scenario = JSON.parse(readFileSync(new URL("../content/scenario.json", import.meta.url), "utf8"));
  const all = new Set([...s.alerts.flatMap((a) => a.reasons), ...s.frames.flatMap((f) => f.tracks.flatMap((t) => t.reasons))]);
  for (const r of all) assert.notEqual(reasonNo(r), r, `mangler oversettelse: ${r}`);
});
