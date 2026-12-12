import { test } from "node:test";
import assert from "node:assert/strict";
import { validerVenteliste } from "./validering.ts";

test("godtar gyldig påmelding og normaliserer e-post", () => {
  const r = validerVenteliste({ epost: "  Ola@Eksempel.no ", rolle: "guide", samtykke: true });
  assert.deepEqual(r, { ok: true, data: { epost: "ola@eksempel.no", rolle: "guide" } });
});

test("avviser feil e-post, rolle og manglende samtykke", () => {
  assert.equal(validerVenteliste({ epost: "ola", rolle: "guide", samtykke: true }).ok, false);
  const r1 = validerVenteliste({ epost: "a@b.no", rolle: "x", samtykke: true });
  assert.equal(r1.ok === false && r1.felt, "rolle");
  const r2 = validerVenteliste({ epost: "a@b.no", rolle: "investor" });
  assert.equal(r2.ok === false && r2.felt, "samtykke");
  assert.equal(validerVenteliste(null).ok, false);
});
