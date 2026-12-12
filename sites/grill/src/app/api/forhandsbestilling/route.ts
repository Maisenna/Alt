import { validerForhandsbestilling } from "@/lib/validering";

// Lagrer forhåndsbestillinger i Supabase via REST med service role. Nøkkelen finnes bare på serveren.
// Uten nøkler svarer ruten 503, og skjemaet går over i demomodus (lagrer i nettleseren).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const resultat = validerForhandsbestilling(body);
  if (!resultat.ok) return Response.json({ feil: resultat.feil, felt: resultat.felt }, { status: 400 });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return Response.json({ feil: "Forhåndsbestilling er ikke koblet til ennå." }, { status: 503 });
  }

  const svar = await fetch(`${url}/rest/v1/forhandsbestillinger`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(resultat.bestilling),
  }).catch(() => null);

  // 409 = e-posten står allerede på listen. Vi svarer likt, så listen ikke avslører hvem som har meldt seg på.
  if (svar && (svar.ok || svar.status === 409)) return Response.json({ ok: true });
  return Response.json({ feil: "Noe gikk galt. Prøv igjen senere." }, { status: 502 });
}
