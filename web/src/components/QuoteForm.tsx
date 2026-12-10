"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PACKAGES } from "@/content/packages";

type Errors = Partial<Record<"package" | "name" | "organisation" | "email" | "phone" | "place" | "message" | "consent", string>>;
type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; text: string };

const FIELDS: { id: keyof Errors; label: string; type?: string; auto?: string; optional?: boolean }[] = [
  { id: "name", label: "Navn", auto: "name" },
  { id: "organisation", label: "Skole, firma eller arena", auto: "organization" },
  { id: "email", label: "E-post", type: "email", auto: "email" },
  { id: "phone", label: "Telefon", type: "tel", auto: "tel", optional: true },
  { id: "place", label: "Sted (kommune)", optional: true },
];

/** Tilbudsskjemaet. Sender til /api/tilbud, som lagrer i Supabase (EU). Ingen betaling. */
export function QuoteForm() {
  const opened = useRef(0);
  const [picked, setPicked] = useState<string | null>(null);
  // «Be om tilbud» på et pakkekort lenker hit med ?pakke=…
  const search = useSyncExternalStore(
    () => () => undefined,
    () => window.location.search,
    () => "",
  );
  const fromUrl = new URLSearchParams(search).get("pakke");
  const pkg = picked ?? (fromUrl && PACKAGES.some((x) => x.key === fromUrl) ? fromUrl : "usikker");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<Errors>({});
  const summary = useRef<HTMLDivElement>(null);

  useEffect(() => {
    opened.current = Date.now();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      package: fd.get("package"),
      name: fd.get("name"),
      organisation: fd.get("organisation"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      place: fd.get("place"),
      message: fd.get("message"),
      consent: fd.get("consent") === "on",
      website: fd.get("website"),
      elapsedMs: Date.now() - opened.current,
    };
    setStatus({ kind: "sending" });
    setErrors({});
    try {
      const r = await fetch("/api/tilbud", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 201) {
        setStatus({ kind: "sent" });
        return;
      }
      if (r.status === 422 && j.errors) {
        setErrors(j.errors);
        setStatus({ kind: "error", text: "Noen felt må rettes." });
      } else {
        setStatus({ kind: "error", text: j.error ?? "Noe gikk galt. Ingenting ble lagret." });
      }
    } catch {
      setStatus({ kind: "error", text: "Fikk ikke kontakt. Sjekk nettet og prøv igjen. Ingenting ble lagret." });
    }
    requestAnimationFrame(() => summary.current?.focus());
  }

  if (status.kind === "sent") {
    return (
      <div className="form-done" role="status" tabIndex={-1}>
        <h3>Takk, forespørselen er mottatt.</h3>
        <p>Vi tar kontakt på e-post for å avtale en befaring.</p>
      </div>
    );
  }

  const err = (id: keyof Errors) => (errors[id] ? `${id}-feil` : undefined);

  return (
    <form className="quote-form" onSubmit={submit} noValidate>
      <div ref={summary} tabIndex={-1} aria-live="assertive" className={status.kind === "error" ? "form-alert" : "sr-only"}>
        {status.kind === "error" ? status.text : ""}
      </div>

      <fieldset className="field" aria-describedby={err("package")}>
        <legend>Pakke</legend>
        <div className="choice-row">
          {[...PACKAGES.map((p) => ({ key: p.key, name: p.name })), { key: "usikker", name: "Vet ikke ennå" }].map((p) => (
            <label key={p.key} className="choice">
              <input type="radio" name="package" value={p.key} checked={pkg === p.key} onChange={() => setPicked(p.key)} />
              <span>{p.name}</span>
            </label>
          ))}
        </div>
        {errors.package && (
          <p id="package-feil" className="field-error">
            {errors.package}
          </p>
        )}
      </fieldset>

      <div className="field-grid">
        {FIELDS.map((f) => (
          <div className="field" key={f.id}>
            <label htmlFor={f.id}>
              {f.label}
              {f.optional && <span className="muted"> (valgfritt)</span>}
            </label>
            <input
              id={f.id}
              name={f.id}
              type={f.type ?? "text"}
              autoComplete={f.auto}
              required={!f.optional}
              aria-invalid={errors[f.id] ? true : undefined}
              aria-describedby={err(f.id)}
            />
            {errors[f.id] && (
              <p id={`${f.id}-feil`} className="field-error">
                {errors[f.id]}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="field">
        <label htmlFor="message">
          Om stedet <span className="muted">(valgfritt)</span>
        </label>
        <textarea id="message" name="message" rows={4} maxLength={2000} aria-describedby={err("message")} placeholder="F.eks. antall bygg, tribuner eller hvor folk samles." />
        {errors.message && (
          <p id="message-feil" className="field-error">
            {errors.message}
          </p>
        )}
      </div>

      {/* Honningkrukke: skjult for mennesker, roboter fyller den ut. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Nettside</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="field">
        <label className="check">
          <input type="checkbox" name="consent" aria-invalid={errors.consent ? true : undefined} aria-describedby={err("consent")} />
          <span>
            Jeg godtar at dere lagrer det jeg skriver her for å svare meg. Det lagres i EU og slettes etter 12 måneder.{" "}
            <a href="/sikkerhet#tilbud">Les mer</a>
          </span>
        </label>
        {errors.consent && (
          <p id="consent-feil" className="field-error">
            {errors.consent}
          </p>
        )}
      </div>

      <button type="submit" className="btn btn-primary" disabled={status.kind === "sending"}>
        <span className="btn-label">{status.kind === "sending" ? "Sender …" : "Be om tilbud"}</span>
      </button>
      <p className="t-small muted">Ingen betaling her. Pris gis etter befaring.</p>
    </form>
  );
}
