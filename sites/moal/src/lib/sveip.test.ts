import { test } from "node:test";
import assert from "node:assert/strict";
import { heroFaser, stegSveip, SVEIP_HALV } from "./sveip.ts";

test("hero: teksten går før personen, og steg 1 er helt inne når steg-filmen festes", () => {
  assert.deepEqual(heroFaser(0), { tekst: 0, ut: 0, steg1: 0 });
  const midt = heroFaser(0.3);
  assert.equal(midt.tekst, 1);
  assert.equal(midt.ut, 0);
  const slutt = heroFaser(1);
  assert.equal(slutt.ut, 1);
  assert.equal(slutt.steg1, 1);
  // Steg 1 begynner først når personen nesten er borte
  assert.ok(heroFaser(0.76).ut > 0.7);
});

test("steg: forrige film ligger under til sveipet er ferdig, begge veier", () => {
  const g = [0.1, 0.33];
  assert.deepEqual(stegSveip(0.02, g), { under: 0, inn: -1, s: 0 });
  const midt = stegSveip(0.1, g);
  assert.equal(midt.under, 0);
  assert.equal(midt.inn, 1);
  assert.ok(Math.abs(midt.s - 0.5) < 1e-9);
  assert.deepEqual(stegSveip(0.1 + SVEIP_HALV + 0.001, g), { under: 1, inn: -1, s: 0 });
  assert.equal(stegSveip(0.33, g).inn, 2);
  assert.deepEqual(stegSveip(0.9, g), { under: 2, inn: -1, s: 0 });
});
