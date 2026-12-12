// Knappetekst der hvert tegn ruller opp ved hover (som referansen, 16 ms stagger). Skjermlesere får hele teksten.
export function Rull({ tekst }: { tekst: string }) {
  return (
    <span className="rull">
      <span className="sr-only">{tekst}</span>
      {Array.from(tekst).map((t, i) => (
        <span key={i} className="rull__tegn" data-tegn={t} style={{ "--i": i } as React.CSSProperties} aria-hidden="true">
          {t}
        </span>
      ))}
    </span>
  );
}
