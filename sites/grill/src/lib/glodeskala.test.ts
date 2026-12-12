import { test } from "node:test";
import assert from "node:assert/strict";
import { avles, fremdrift, plassering, klem } from "./glodeskala.ts";

test("avles: endene av skalaen", () => {
  assert.deepEqual(avles(0), { trinn: 0, grader: 400, synlig: false });
  assert.deepEqual(avles(1), { trinn: 5, grader: 1300, synlig: true });
});

test("avles: midt mellom trinn rundes til nærmeste 50 °C", () => {
  // v = 0.3 → p = 1.5, midt mellom 600 og 800
  assert.equal(avles(0.3).grader, 700);
  assert.equal(avles(0.3).trinn, 2);
});

test("avles: under ca. 550 °C gløder ikke kullet synlig", () => {
  assert.equal(avles(0.1).synlig, false); // ca. 500 °C
  assert.equal(avles(0.2).synlig, true); // ca. 600 °C
});

test("avles: tåler tall utenfor 0–1 og NaN", () => {
  assert.equal(avles(-3).grader, 400);
  assert.equal(avles(9).grader, 1300);
  assert.equal(avles(Number.NaN).grader, 400);
});

test("plassering: midt i første og siste felt", () => {
  assert.equal(plassering(0), 1 / 12);
  assert.equal(plassering(5), 11 / 12);
  assert.equal(plassering(99), 11 / 12);
});

const side = [
  { topp: 0, hoyde: 800, trinn: 0 },
  { topp: 800, hoyde: 1000, trinn: 1 },
  { topp: 1800, hoyde: 1000, trinn: 5 },
  { topp: 2800, hoyde: 1000, trinn: "avkjoling" },
] as const;

test("fremdrift: varmes fra trinnet mot neste gjennom seksjonen", () => {
  assert.equal(fremdrift(side, 0), 0);
  assert.equal(fremdrift(side, 400), 0.5);
  assert.equal(fremdrift(side, 1300), 1.5);
});

test("fremdrift: det hvite trinnet blir stående på 5", () => {
  assert.equal(fremdrift(side, 2300), 5);
});

test("fremdrift: avkjølingen går fra hvit til svart", () => {
  assert.equal(fremdrift(side, 2800), 5);
  assert.equal(fremdrift(side, 3300), 2.5);
  assert.equal(fremdrift(side, 5000), 0);
});

test("fremdrift: tom side og punkt over første seksjon", () => {
  assert.equal(fremdrift([], 100), 0);
  assert.equal(fremdrift(side, -50), 0);
});

test("klem", () => {
  assert.equal(klem(5, 0, 1), 1);
  assert.equal(klem(-5, 0, 1), 0);
  assert.equal(klem(Infinity, 0, 1), 0);
});
