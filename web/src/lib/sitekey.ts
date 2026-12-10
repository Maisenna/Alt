/** Nøkler for anleggsservere. Nøkkelen vises én gang; databasen har bare SHA-256 av den. */
import { createHash, randomBytes } from "node:crypto";

export const SITE_KEY_PREFIX = "dd_live_";
const SITE_KEY = /^dd_live_[A-Za-z0-9_-]{32,128}$/;

export function newSiteKey(): string {
  return SITE_KEY_PREFIX + randomBytes(32).toString("base64url");
}

export function hashSiteKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

/** Nøkkelen fra «Authorization: Bearer …», eller null hvis den mangler eller har feil form. */
export function keyFromAuthHeader(header: string | null): string | null {
  if (!header) return null;
  const m = header.match(/^Bearer\s+(\S+)$/);
  if (!m || !SITE_KEY.test(m[1])) return null;
  return m[1];
}
