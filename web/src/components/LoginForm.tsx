"use client";

import { useState } from "react";
import { browserClient, liveEnabled } from "@/client/supabase";

/**
 * Innlogging med lenke på e-post. Bare e-poster vi har lagt inn får lenke (ingen egenregistrering).
 * Svaret er det samme om e-posten finnes eller ikke, så skjemaet avslører ikke hvem som er kunde.
 */
export function LoginForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");

  if (!liveEnabled) {
    return (
      <p className="form-alert" role="status">
        Innlogging er ikke slått på ennå. Demoen ligger på dashbordet.
      </p>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setState("error");
      setMsg("Skriv en gyldig e-postadresse.");
      return;
    }
    const sb = browserClient();
    if (!sb) return;
    setState("sending");
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/dashbord` },
    });
    if (error && error.status === 429) {
      setState("error");
      setMsg("For mange forsøk. Vent litt og prøv igjen.");
      return;
    }
    if (error && (error.status ?? 0) >= 500) {
      setState("error");
      setMsg("Innloggingen svarer ikke akkurat nå. Prøv igjen om litt.");
      return;
    }
    setState("sent");
  }

  if (state === "sent") {
    return (
      <div className="form-done" role="status">
        <h3>Sjekk e-posten.</h3>
        <p>Hvis adressen har tilgang til et anlegg, har vi sendt en lenke. Den virker én gang og går ut etter en time.</p>
      </div>
    );
  }

  return (
    <form className="quote-form" onSubmit={submit} noValidate>
      {state === "error" && (
        <p className="form-alert" role="alert">
          {msg}
        </p>
      )}
      <div className="field">
        <label htmlFor="email">E-post</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
        <span className="btn-label">{state === "sending" ? "Sender …" : "Send meg en innloggingslenke"}</span>
      </button>
    </form>
  );
}
