import { test } from "node:test";
import assert from "node:assert/strict";
import { dollarKompakt, dollarHel, tellMellom, arsinntekt, folgereLangsBue } from "./tall.ts";

test("kompakt dollarformat", () => {
  assert.equal(dollarKompakt(12e9), "$12B");
  assert.equal(dollarKompakt(10.7e6), "$10.7M");
  assert.equal(dollarKompakt(950), "$950");
});

test("hel dollar med tusenskille", () => {
  assert.equal(dollarHel(96000), "$96,000");
});

test("teller mellom to tall", () => {
  assert.equal(tellMellom(10, 12, 0), 10);
  assert.equal(tellMellom(10, 12, 1), 12);
  assert.equal(tellMellom(8.8, 10.7, 0.5, 1), 9.8);
  assert.equal(tellMellom(0, 10, 2), 10);
});

test("årsinntekt og ugyldige verdier", () => {
  assert.equal(arsinntekt(800, 10), 96000);
  assert.equal(arsinntekt(-1, 10), 0);
  assert.equal(arsinntekt(Number.NaN, 10), 0);
});

test("følgere langs buen går fra start til slutt", () => {
  assert.equal(folgereLangsBue(800, 50000, 0), 800);
  assert.equal(folgereLangsBue(800, 50000, 1), 50000);
  const midt = folgereLangsBue(800, 50000, 0.5);
  assert.ok(midt > 800 && midt < 25400);
});
