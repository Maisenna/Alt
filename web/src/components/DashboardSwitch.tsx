"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { browserClient, liveEnabled } from "@/client/supabase";
import type { Scenario } from "@/lib/types";
import { Dashboard } from "./Dashboard";
import { LiveDashboard, type SiteRow } from "./LiveDashboard";

type Mode = { kind: "demo" } | { kind: "loading" } | { kind: "live"; sites: SiteRow[] } | { kind: "no-site"; email: string };

/**
 * Innlogget kunde med et anlegg: live-dashbordet. Alle andre, og alltid når Supabase ikke er satt opp: demoen.
 */
export function DashboardSwitch({ scenario }: { scenario: Scenario }) {
  const [mode, setMode] = useState<Mode>(liveEnabled ? { kind: "loading" } : { kind: "demo" });
  const sb = browserClient();

  useEffect(() => {
    if (!sb) return;
    let alive = true;
    const load = async (session: Session | null) => {
      if (!session) return alive && setMode({ kind: "demo" });
      const { data, error } = await sb.from("sites").select("id, name").order("name");
      if (!alive) return;
      if (error || !data?.length) setMode({ kind: "no-site", email: session.user.email ?? "" });
      else setMode({ kind: "live", sites: data as SiteRow[] });
    };
    sb.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      load(session);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [sb]);

  const signOut = async () => {
    await sb?.auth.signOut();
    setMode({ kind: "demo" });
  };

  if (mode.kind === "loading") {
    return (
      <div className="container dash" role="status">
        <p className="empty">Laster …</p>
      </div>
    );
  }
  if (mode.kind === "live" && sb) return <LiveDashboard sb={sb} sites={mode.sites} onSignOut={signOut} />;

  return (
    <>
      {mode.kind === "no-site" && (
        <div className="container">
          <div className="banner banner-INFO" role="status" style={{ marginTop: 16 }}>
            {mode.email} er logget inn, men har ikke tilgang til noe anlegg ennå. Under ser du demoen.{" "}
            <button className="link-btn" onClick={signOut}>
              Logg ut
            </button>
          </div>
        </div>
      )}
      {mode.kind === "demo" && liveEnabled && (
        <div className="container">
          <p className="t-small muted" style={{ marginTop: 16 }}>
            Kunde? <Link href="/logg-inn">Logg inn</Link> for å se ditt eget anlegg live.
          </p>
        </div>
      )}
      <Dashboard scenario={scenario} />
    </>
  );
}
