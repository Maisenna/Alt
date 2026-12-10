import { test } from "node:test";
import assert from "node:assert/strict";
import { validateQuote } from "./quote.ts";

const good = {
  package: "stadion",
  name: "  Kari   Nordmann ",
  organisation: "Eksempel IL",
  email: "Kari@Example.no",
  phone: "+47 900 00 000",
  place: "",
  message: "Kampdager fra april.\r\nTo tribuner.",
  consent: true,
  website: "",
  elapsedMs: 12_000,
};

test("et gyldig skjema blir ryddet", () => {
  const r = validateQuote(good);
  assert.ok(r.ok);
  assert.equal(r.value.name, "Kari Nordmann");
  assert.equal(r.value.email, "kari@example.no");
  assert.equal(r.value.place, null);
  assert.equal(r.value.message, "Kampdager fra april.\nTo tribuner.");
});

test("manglende felt gir en norsk feilmelding per felt", () => {
  const r = validateQuote({ ...good, package: "alt", email: "ikke-epost", name: "", consent: false });
  assert.ok(!r.ok && "errors" in r);
  assert.deepEqual(Object.keys(r.errors).sort(), ["consent", "email", "name", "package"]);
});

test("honningkrukke og for rask utfylling regnes som robot", () => {
  const a = validateQuote({ ...good, website: "http://spam" });
  const b = validateQuote({ ...good, elapsedMs: 800 });
  assert.ok(!a.ok && "spam" in a);
  assert.ok(!b.ok && "spam" in b);
});

test("grenser som i tabellen", () => {
  assert.ok(!validateQuote({ ...good, message: "x".repeat(2001) }).ok);
  assert.ok(!validateQuote({ ...good, phone: "ring meg" }).ok);
  assert.ok(!validateQuote(null).ok);
  assert.ok(validateQuote({ ...good, package: "usikker" }).ok);
});
