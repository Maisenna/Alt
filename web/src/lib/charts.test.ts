import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHOSEN_CONF, CLASS_SCORES, TEST_FRAMES, THRESHOLD_CURVE } from "../content/charts.ts";
import { argmax, decimal, linearScale } from "./charts.ts";

const b = JSON.parse(readFileSync(new URL("../../../docs/results/end_to_end.json", import.meta.url), "utf8")).B_camera;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

test("terskelkurven er den som er målt på valideringsdataene", () => {
  const raw = b.threshold_from_val.val_drone_f1_by_conf as Record<string, number>;
  const keys = Object.keys(raw);
  assert.equal(THRESHOLD_CURVE.length, keys.length);
  for (const p of THRESHOLD_CURVE) {
    const k = keys.find((x) => Number(x) === p.conf);
    assert.ok(k, `terskel ${p.conf} mangler i fila`);
    assert.equal(p.f1, r3(raw[k]));
  }
  assert.equal(CHOSEN_CONF, b.threshold_from_val.drone_conf);
  assert.equal(THRESHOLD_CURVE[argmax(THRESHOLD_CURVE.map((p) => p.f1))].conf, CHOSEN_CONF);
});

test("klassetallene er de som er målt på testdataene", () => {
  const m = b["frame_level_valthr_iou0.5"];
  assert.equal(TEST_FRAMES, m.frames);
  assert.equal(CLASS_SCORES.length, 4);
  for (const c of CLASS_SCORES) {
    assert.equal(c.f1, r3(m[c.key].f1), c.key);
    assert.equal(c.precision, r3(m[c.key].precision), c.key);
    assert.equal(c.recall, r3(m[c.key].recall), c.key);
  }
  for (let i = 1; i < CLASS_SCORES.length; i++) assert.ok(CLASS_SCORES[i - 1].f1 >= CLASS_SCORES[i].f1, "sortert");
});

test("hjelpefunksjonene", () => {
  const s = linearScale([0, 1], [100, 0]);
  assert.equal(s(0), 100);
  assert.equal(s(0.25), 75);
  assert.equal(decimal(0.808), "0,808");
  assert.equal(decimal(0.3, 2), "0,30");
  assert.equal(argmax([1, 3, 3, 2]), 1);
});
