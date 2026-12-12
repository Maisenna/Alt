import { test } from "node:test";
import assert from "node:assert/strict";
import { validerForhandsbestilling, MAKS } from "./validering.ts";

const gyldig = { navn: "  Kari   Nordmann ", epost: " Kari@Eksempel.NO ", postnummer: "0150", melding: "", samtykke: true };

test("godtar et gyldig skjema og rydder i feltene", () => {
  const r = validerForhandsbestilling(gyldig);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.deepEqual(r.bestilling, { navn: "Kari Nordmann", epost: "kari@eksempel.no", postnummer: "0150", melding: null });
});

test("postnummer og melding er valgfrie", () => {
  const r = validerForhandsbestilling({ ...gyldig, postnummer: "", melding: undefined });
  assert.equal(r.ok, true);
});

test("avviser noe som ikke er et objekt", () => {
  for (const input of [null, undefined, "tekst", 3, []]) {
    const r = validerForhandsbestilling(input);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.felt, "skjema");
  }
});

test("krever navn med minst to tegn", () => {
  const r = validerForhandsbestilling({ ...gyldig, navn: " a " });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.felt, "navn");
});

test("avviser for langt navn", () => {
  const r = validerForhandsbestilling({ ...gyldig, navn: "x".repeat(MAKS.navn + 1) });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.felt, "navn");
});

test("avviser ugyldig e-post", () => {
  for (const epost of ["", "kari", "kari@", "kari@eksempel", "ka ri@eksempel.no", 42]) {
    const r = validerForhandsbestilling({ ...gyldig, epost });
    assert.equal(r.ok, false, String(epost));
    if (!r.ok) assert.equal(r.felt, "epost");
  }
});

test("postnummer må ha fire sifre", () => {
  for (const postnummer of ["123", "12345", "abcd"]) {
    const r = validerForhandsbestilling({ ...gyldig, postnummer });
    assert.equal(r.ok, false, postnummer);
    if (!r.ok) assert.equal(r.felt, "postnummer");
  }
});

test("avviser for lang melding", () => {
  const r = validerForhandsbestilling({ ...gyldig, melding: "x".repeat(MAKS.melding + 1) });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.felt, "melding");
});

test("krever samtykke som ekte true", () => {
  for (const samtykke of [false, "true", "on", 1, undefined]) {
    const r = validerForhandsbestilling({ ...gyldig, samtykke });
    assert.equal(r.ok, false, String(samtykke));
    if (!r.ok) assert.equal(r.felt, "samtykke");
  }
});
