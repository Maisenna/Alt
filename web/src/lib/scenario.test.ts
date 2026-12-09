import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { privacyViolations, validateScenario } from "./scenario.ts";
import type { Scenario } from "./types.ts";

const load = (): Scenario => JSON.parse(readFileSync(new URL("../content/scenario.json", import.meta.url), "utf8"));

test("scenariofila fra Python-motoren er gyldig", () => {
  assert.deepEqual(validateScenario(load()), []);
});

test("personvern: ingen operatør-ID eller nøyaktig pilot uten alarm i scenariet", () => {
  assert.deepEqual(privacyViolations(load()), []);
});

test("personvernsjekken fanger et brudd", () => {
  const s = load();
  const f = s.frames.find((x) => x.tracks.some((t) => t.level !== "ALERT" && t.pilot));
  assert.ok(f, "scenariet skal ha en pilot uten alarm");
  const t = f.tracks.find((x) => x.level !== "ALERT" && x.pilot)!;
  t.operator_id = "NORLEKKASJE";
  t.pilot!.precision_m = 0;
  assert.equal(privacyViolations(s).length, 2);
});

test("bruksscenariet viser det det skal (kampdag)", () => {
  const s = load();
  const levelsOf = (key: string) => s.alerts.filter((a) => trackOf(s, a.track_id) === key).map((a) => a.level);
  // B: Remote ID-drone som flyr inn i sonen gir alarm.
  assert.ok(s.alerts.some((a) => a.level === "ALERT" && a.reasons.includes("cooperative drone inside protected zone")));
  // A: lovlig flyging 1,5 km unna gir aldri advarsel eller alarm.
  assert.deepEqual(levelsOf("A"), []);
  // Mikrofonen alene gir aldri alarm.
  for (const a of s.alerts) {
    const tr = s.frames[Math.ceil(a.t)].tracks.find((x) => x.id === a.track_id);
    if (a.level === "ALERT" && tr) assert.notDeepEqual(tr.sensors, ["acoustic"]);
  }
});

/** Hvilken kontakt (A–E) et spor hører til, ut fra drone-ID og tid. */
function trackOf(s: Scenario, id: number): string | null {
  for (const f of s.frames) {
    const tr = f.tracks.find((x) => x.id === id);
    if (tr?.drone_id?.endsWith("DEMO1")) return "A";
    if (tr?.drone_id?.endsWith("DEMO2")) return "B";
  }
  return null;
}
