import { test } from "node:test";
import assert from "node:assert/strict";
import { SEGMENTER, segmentFremdrift, stegTilstand } from "./steg.ts";

test("hvilestedene viser riktig steg", () => {
  assert.equal(stegTilstand(0).aktiv, 0);
  assert.equal(stegTilstand(0.2).aktiv, 1);
  assert.equal(stegTilstand(0.45).aktiv, 2);
  assert.equal(stegTilstand(0.905).aktiv, 2);
  assert.equal(stegTilstand(-1).aktiv, 0);
  assert.equal(stegTilstand(2).aktiv, 2);
});

test("stegpillene fylles i hver sin overgang", () => {
  const ved2 = stegTilstand(0.2).piller;
  assert.equal(ved2[0], 1);
  assert.equal(ved2[1], 0);
  assert.deepEqual(stegTilstand(1).piller, [1, 1, 1]);
});

test("buen tegnes i tredje overgang og kortet kommer i siste", () => {
  assert.equal(stegTilstand(0.45).bue, 0);
  assert.equal(stegTilstand(0.725).bue, 1);
  assert.equal(stegTilstand(0.725).slutt, 0);
  assert.equal(stegTilstand(0.905).slutt, 1);
});

test("overgangene ligger i rekkefølge uten overlapp", () => {
  for (let i = 1; i < SEGMENTER.length; i++) assert.ok(SEGMENTER[i].fra >= SEGMENTER[i - 1].til);
  assert.equal(segmentFremdrift(0.1, { fra: 0, til: 0.2, varighet: 1 }), 0.5);
});
