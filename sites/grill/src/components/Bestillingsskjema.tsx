"use client";

import { useRef, useState, type FormEvent } from "react";
import { bestill } from "@/content/side";
import { MAKS, validerForhandsbestilling, type Valideringsresultat } from "@/lib/validering";

type Felt = Exclude<Extract<Valideringsresultat, { ok: false }>["felt"], "skjema">;
type Status = { type: "klar" } | { type: "sender" } | { type: "ferdig"; demo: boolean } | { type: "feil"; tekst: string };

const DEMO_NOKKEL = "glod-forhandsbestillinger";

/** Lagrer i nettleseren når API-et svarer 503 (ingen Supabase-nøkler). Ingenting sendes noe sted. */
function lagreDemo(bestilling: object) {
  try {
    const liste = JSON.parse(localStorage.getItem(DEMO_NOKKEL) ?? "[]") as unknown[];
    liste.push({ ...bestilling, lagret: new Date().toISOString() });
    localStorage.setItem(DEMO_NOKKEL, JSON.stringify(liste));
  } catch {
    // Privat modus eller full lagring: demoen viser takk likevel, siden ingenting skal sendes.
  }
}

export function Bestillingsskjema() {
  const [status, setStatus] = useState<Status>({ type: "klar" });
  const [feil, setFeil] = useState<{ felt: Felt; tekst: string } | null>(null);
  const skjema = useRef<HTMLFormElement>(null);
  const takk = useRef<HTMLDivElement>(null);

  function visFeil(felt: Felt, tekst: string) {
    setFeil({ felt, tekst });
    const el = skjema.current?.elements.namedItem(felt);
    if (el instanceof HTMLElement) el.focus();
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      navn: fd.get("navn"),
      epost: fd.get("epost"),
      postnummer: fd.get("postnummer"),
      melding: fd.get("melding"),
      samtykke: fd.get("samtykke") === "ja",
    };
    const sjekk = validerForhandsbestilling(data);
    if (!sjekk.ok) {
      if (sjekk.felt !== "skjema") visFeil(sjekk.felt, sjekk.feil);
      return;
    }
    setFeil(null);
    setStatus({ type: "sender" });

    try {
      const svar = await fetch("/api/forhandsbestilling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (svar.status === 503) {
        lagreDemo(sjekk.bestilling);
        ferdig(true);
      } else if (svar.ok) {
        ferdig(false);
      } else {
        const body = (await svar.json().catch(() => ({}))) as { feil?: string; felt?: string };
        if (svar.status === 400 && body.felt && body.felt !== "skjema" && body.feil) {
          setStatus({ type: "klar" });
          visFeil(body.felt as Felt, body.feil);
        } else setStatus({ type: "feil", tekst: body.feil ?? bestill.feil });
      }
    } catch {
      setStatus({ type: "feil", tekst: bestill.feil });
    }
  }

  function ferdig(demo: boolean) {
    setStatus({ type: "ferdig", demo });
    skjema.current?.reset();
    requestAnimationFrame(() => takk.current?.focus());
  }

  if (status.type === "ferdig") {
    return (
      <div ref={takk} className="takk" tabIndex={-1} role="status">
        <p className="takk-tittel">{status.demo ? bestill.ferdigDemo : bestill.ferdig}</p>
        <button type="button" className="lenkeknapp" onClick={() => setStatus({ type: "klar" })}>
          Send en til
        </button>
      </div>
    );
  }

  const egenskaper = (felt: Felt) => ({
    "aria-invalid": feil?.felt === felt ? true : undefined,
    "aria-describedby": feil?.felt === felt ? `feil-${felt}` : undefined,
  });
  const feilmelding = (felt: Felt) =>
    feil?.felt === felt ? (
      <p className="feltfeil" id={`feil-${felt}`}>
        {feil.tekst}
      </p>
    ) : null;

  return (
    <form ref={skjema} className="skjema" onSubmit={send} noValidate>
      <div className="felt">
        <label htmlFor="navn">{bestill.felt.navn}</label>
        <input id="navn" name="navn" type="text" autoComplete="name" required maxLength={MAKS.navn} {...egenskaper("navn")} />
        {feilmelding("navn")}
      </div>
      <div className="felt">
        <label htmlFor="epost">{bestill.felt.epost}</label>
        <input
          id="epost"
          name="epost"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={MAKS.epost}
          {...egenskaper("epost")}
        />
        {feilmelding("epost")}
      </div>
      <div className="felt">
        <label htmlFor="postnummer">{bestill.felt.postnummer}</label>
        <input
          id="postnummer"
          name="postnummer"
          type="text"
          autoComplete="postal-code"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          {...egenskaper("postnummer")}
        />
        {feilmelding("postnummer")}
      </div>
      <div className="felt">
        <label htmlFor="melding">{bestill.felt.melding}</label>
        <textarea id="melding" name="melding" rows={3} maxLength={MAKS.melding} {...egenskaper("melding")} />
        {feilmelding("melding")}
      </div>
      <div className="felt felt-avkryss">
        <input id="samtykke" name="samtykke" type="checkbox" value="ja" required {...egenskaper("samtykke")} />
        <label htmlFor="samtykke">{bestill.felt.samtykke}</label>
        {feilmelding("samtykke")}
      </div>
      <button className="knapp" type="submit" disabled={status.type === "sender"}>
        {status.type === "sender" ? bestill.sender : bestill.knapp}
      </button>
      <p className="skjemastatus" role="status" aria-live="polite">
        {status.type === "feil" ? status.tekst : ""}
      </p>
    </form>
  );
}
