/** Tilbudsskjemaet på /pakker: kontroll av feltene. Samme grenser som tabellen quote_requests. */

export const PACKAGE_KEYS = ["skole", "hovedkontor", "stadion", "usikker"] as const;
export type PackageKey = (typeof PACKAGE_KEYS)[number];

/** Endres når personvernteksten for skjemaet endres. Lagres sammen med hver forespørsel. */
export const QUOTE_PRIVACY_VERSION = "2026-12";

/** Skjemaet regnes som sendt av en robot hvis det sendes raskere enn dette etter at siden ble åpnet. */
export const MIN_FILL_MS = 3000;

export type QuoteInput = {
  package: PackageKey;
  name: string;
  organisation: string;
  email: string;
  phone: string | null;
  place: string | null;
  message: string | null;
};

export type QuoteResult =
  | { ok: true; value: QuoteInput }
  | { ok: false; errors: Partial<Record<keyof QuoteInput | "consent", string>> }
  | { ok: false; spam: true };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^[+0-9 ()-]{5,30}$/;

function text(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

function longText(v: unknown): string {
  return typeof v === "string" ? v.trim().replace(/\r\n/g, "\n") : "";
}

/**
 * Sjekker skjemaet. `website` er et skjult felt (honningkrukke) som bare roboter fyller ut, og
 * `elapsedMs` er tiden fra siden ble åpnet til skjemaet ble sendt.
 */
export function validateQuote(raw: unknown): QuoteResult {
  const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (text(b.website) !== "") return { ok: false, spam: true };
  if (typeof b.elapsedMs === "number" && b.elapsedMs < MIN_FILL_MS) return { ok: false, spam: true };

  const errors: Partial<Record<keyof QuoteInput | "consent", string>> = {};
  const pkg = text(b.package) as PackageKey;
  if (!PACKAGE_KEYS.includes(pkg)) errors.package = "Velg en pakke, eller «Vet ikke ennå».";
  const name = text(b.name);
  if (name.length < 2 || name.length > 100) errors.name = "Skriv navnet ditt.";
  const organisation = text(b.organisation);
  if (organisation.length < 2 || organisation.length > 150) errors.organisation = "Skriv navnet på skolen, firmaet eller arenaen.";
  const email = text(b.email).toLowerCase();
  if (!EMAIL.test(email) || email.length > 200) errors.email = "Skriv en gyldig e-postadresse.";
  const phone = text(b.phone);
  if (phone && !PHONE.test(phone)) errors.phone = "Telefonnummeret kan bare ha tall, mellomrom og +.";
  const place = text(b.place);
  if (place.length > 150) errors.place = "Maks 150 tegn.";
  const message = longText(b.message);
  if (message.length > 2000) errors.message = "Maks 2000 tegn.";
  if (b.consent !== true) errors.consent = "Du må godta at vi lagrer forespørselen.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { package: pkg, name, organisation, email, phone: phone || null, place: place || null, message: message || null },
  };
}
