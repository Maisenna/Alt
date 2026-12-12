// Egne ikoner. moal-merket er to ringer (et mål), tegnet for denne siden.
export function Merke({ tittel }: { tittel?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden={tittel ? undefined : true} role={tittel ? "img" : undefined}>
      {tittel ? <title>{tittel}</title> : null}
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="3.25" fill="currentColor" />
    </svg>
  );
}

export function Pil({ retning = "hoyre" }: { retning?: "hoyre" | "venstre" }) {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" style={retning === "venstre" ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M2 6h8M6.5 2.5 10 6 6.5 9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Info() {
  return <span className="pille__prikk" aria-hidden="true">i</span>;
}
