#!/usr/bin/env node
// Oppretter et anlegg, lager nøkkelen anleggsserveren skal bruke, og inviterer kunden på e-post.
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/new-site.mjs --name "Eksempel IL" --email vakt@example.no
// Nøkkelen vises bare én gang. Databasen lagrer bare SHA-256 av den.
// Trekk tilbake en nøkkel:  update public.site_keys set revoked_at = now() where id = …;  (SQL-editoren i Supabase)
import { createHash, randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";

const { values } = parseArgs({ options: { name: { type: "string" }, email: { type: "string", multiple: true }, site: { type: "string" } } });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Sett NEXT_PUBLIC_SUPABASE_URL og SUPABASE_SERVICE_ROLE_KEY.");
if (!values.site && !values.name) throw new Error('Bruk --name "Navn på anlegget" (nytt) eller --site <id> (eksisterende).');
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let siteId = values.site;
if (!siteId) {
  const { data, error } = await sb.from("sites").insert({ name: values.name }).select("id").single();
  if (error) throw error;
  siteId = data.id;
  console.log(`Anlegg opprettet: ${values.name} (${siteId})`);
}

const siteKey = "dd_live_" + randomBytes(32).toString("base64url");
const { error: kErr } = await sb
  .from("site_keys")
  .insert({ site_id: siteId, key_hash: createHash("sha256").update(siteKey).digest("hex"), label: new Date().toISOString().slice(0, 10) });
if (kErr) throw kErr;

for (const email of values.email ?? []) {
  let userId;
  const inv = await sb.auth.admin.inviteUserByEmail(email, { redirectTo: process.env.SITE_ORIGIN ? `${process.env.SITE_ORIGIN}/dashbord` : undefined });
  if (inv.data?.user) {
    userId = inv.data.user.id;
    console.log(`Invitasjon sendt til ${email}`);
  } else {
    // Finnes allerede: finn brukeren.
    for (let page = 1; !userId && page < 50; page++) {
      const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
      if (data.users.length < 200) break;
    }
    if (!userId) throw inv.error ?? new Error(`Fant ikke ${email}`);
    console.log(`${email} finnes allerede, gir tilgang`);
  }
  const { error } = await sb.from("site_members").upsert({ site_id: siteId, user_id: userId });
  if (error) throw error;
}

console.log(`
Legg dette i /etc/dronedetect.env på anleggsserveren (vises bare nå):
DD_CLOUD_URL=${process.env.SITE_ORIGIN ?? "https://<nettsiden>"}/api/ingest
DD_SITE_KEY=${siteKey}

Sjekk deretter: python -m dronedetect.doctor --site <fil> --online`);
