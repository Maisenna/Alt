import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { PACKAGES } from "../content/packages.ts";
import { PACKAGE_KEYS } from "./quote.ts";

test("pakkene og skjemaet har samme nøkler", () => {
  assert.deepEqual([...PACKAGES.map((p) => p.key), "usikker"], [...PACKAGE_KEYS]);
});

test("alle pakkebilder finnes i alle størrelser og formater", () => {
  const widths: Record<string, number[]> = { pakke: [480, 800, 1200], scene: [640, 1100, 1600] };
  for (const p of PACKAGES) {
    for (const name of [p.image, p.scene]) {
      for (const w of widths[name.split("-")[0]]) {
        for (const ext of ["avif", "webp"]) {
          assert.ok(existsSync(new URL(`../../public/bilder/${name}-${w}.${ext}`, import.meta.url)), `${name}-${w}.${ext}`);
        }
      }
    }
    assert.match(p.imageAlt, /^Illustrasjon/);
    assert.match(p.sceneAlt, /^Illustrasjon/);
  }
});

test("radar loves ikke som testet", () => {
  const stadion = PACKAGES.find((p) => p.key === "stadion")!;
  assert.ok(stadion.limits.some((l) => /ikke med en ekte radar/.test(l)));
});
