import { test } from "node:test";
import assert from "node:assert/strict";
import { folgFilm, BAK_GRENSE, FRAM_GRENSE } from "./film.ts";

test("filmen spiller fram til målet i stedet for å søke", () => {
  const v = folgFilm(1, 1.3, false);
  assert.equal(v.handling, "spill");
  if (v.handling === "spill") assert.ok(v.fart > 1 && v.fart <= 6);
});

test("filmen pauser når den har nådd målet, og gjør ingenting om den alt står", () => {
  assert.deepEqual(folgFilm(2, 2.01, true), { handling: "pause" });
  assert.deepEqual(folgFilm(2, 2.01, false), { handling: "ingen" });
});

test("søk bare ved store hopp eller når målet ligger bak", () => {
  assert.equal(folgFilm(1, 1 + FRAM_GRENSE + 0.1, true).handling, "sok");
  assert.equal(folgFilm(1, 1 - BAK_GRENSE - 0.05, true).handling, "sok");
  // litt bak tåles (unngår søk ved små rykk bakover)
  assert.notEqual(folgFilm(1, 1 - BAK_GRENSE / 2, true).handling, "sok");
});
