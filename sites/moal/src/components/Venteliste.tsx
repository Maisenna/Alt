"use client";
import { useEffect, useRef, useState } from "react";
import { venteliste as v } from "@/content/side";
import { validerVenteliste } from "@/lib/validering";
import { stoppRulling } from "./rulling";

type Status = { type: "klar" } | { type: "sender" } | { type: "ok"; demo: boolean } | { type: "feil"; tekst: string; felt?: string };

// Ventelisten åpnes av alle knapper med data-venteliste. Uten Supabase-nøkler (503) lagres svaret bare i nettleseren.
export function Venteliste() {
  const dialog = useRef<HTMLDialogElement>(null);
  const forrige = useRef<HTMLElement | null>(null);
  const [status, setStatus] = useState<Status>({ type: "klar" });

  useEffect(() => {
    const klikk = (e: MouseEvent) => {
      const knapp = (e.target as HTMLElement).closest<HTMLElement>("[data-venteliste]");
      if (!knapp || !dialog.current) return;
      e.preventDefault();
      forrige.current = knapp;
      setStatus({ type: "klar" });
      dialog.current.showModal();
      stoppRulling(true);
    };
    document.addEventListener("click", klikk);
    const d = dialog.current;
    const lukket = () => {
      stoppRulling(false);
      forrige.current?.focus();
    };
    d?.addEventListener("close", lukket);
    return () => {
      document.removeEventListener("click", klikk);
      d?.removeEventListener("close", lukket);
    };
  }, []);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const input = { epost: String(f.get("epost") ?? ""), rolle: String(f.get("rolle") ?? ""), samtykke: f.get("samtykke") === "on" };
    const sjekk = validerVenteliste(input);
    if (!sjekk.ok) {
      setStatus({ type: "feil", tekst: sjekk.feil, felt: sjekk.felt });
      return;
    }
    setStatus({ type: "sender" });
    try {
      const svar = await fetch("/api/venteliste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (svar.ok) return setStatus({ type: "ok", demo: false });
      if (svar.status === 503) {
        const liste = JSON.parse(localStorage.getItem("moal-venteliste") ?? "[]") as unknown[];
        liste.push({ ...sjekk.data, tid: new Date().toISOString() });
        localStorage.setItem("moal-venteliste", JSON.stringify(liste));
        return setStatus({ type: "ok", demo: true });
      }
      const data = (await svar.json().catch(() => ({}))) as { feil?: string };
      setStatus({ type: "feil", tekst: data.feil ?? "Something went wrong. Please try again." });
    } catch {
      setStatus({ type: "feil", tekst: "No connection. Please try again." });
    }
  }

  const feilFelt = status.type === "feil" ? status.felt : undefined;

  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="venteliste-tittel">
      <div className="dialog__innhold">
        <div className="dialog__topp">
          <div>
            <h2 id="venteliste-tittel" className="t-h5">
              {v.tittel}
            </h2>
            <p className="t-body-s dempet" style={{ marginTop: "0.5rem" }}>
              {v.tekst}
            </p>
          </div>
          <button type="button" className="dialog__lukk" onClick={() => dialog.current?.close()} aria-label={v.lukk}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>
        {status.type === "ok" ? (
          <div className="skjema__ok" role="status">
            <p>{v.takk}</p>
            {status.demo ? <p className="t-body-s dempet">{v.demo}</p> : null}
          </div>
        ) : (
          <form className="skjema" onSubmit={send} noValidate>
            <label className="felt">
              {v.epost}
              <input
                type="email"
                name="epost"
                autoComplete="email"
                required
                aria-invalid={feilFelt === "epost" || undefined}
                aria-describedby={feilFelt === "epost" ? "skjema-feil" : undefined}
              />
            </label>
            <fieldset className="valg" aria-describedby={feilFelt === "rolle" ? "skjema-feil" : undefined}>
              <legend>{v.rolle}</legend>
              {v.roller.map((r, i) => (
                <label key={r.verdi}>
                  <input type="radio" name="rolle" value={r.verdi} defaultChecked={i === 0} />
                  {r.tekst}
                </label>
              ))}
            </fieldset>
            <label className="samtykke">
              <input type="checkbox" name="samtykke" aria-invalid={feilFelt === "samtykke" || undefined} />
              {v.samtykke}
            </label>
            {status.type === "feil" ? (
              <p id="skjema-feil" className="skjema__feil" role="alert">
                {status.tekst}
              </p>
            ) : null}
            <button type="submit" className="knapp knapp--solid" disabled={status.type === "sender"}>
              {status.type === "sender" ? v.sender : v.send}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
