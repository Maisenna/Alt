import { kapital } from "@/content/side";

// Egen tegning av en app-skjerm i en telefonramme. Fiktivt fond og fiktive tall (PLASSHOLDER).
export function TelefonApp({ variant = 0 }: { variant?: number }) {
  const t = kapital.telefon;
  const kurver = [
    "M0,52 C20,50 30,44 45,46 C60,48 70,30 85,32 C100,34 110,18 125,20 C140,22 150,8 160,6",
    "M0,40 C15,44 30,50 45,42 C60,34 75,38 90,28 C105,18 120,24 135,14 C145,8 155,10 160,4",
    "M0,56 C25,54 35,48 50,40 C65,32 80,36 95,26 C110,16 125,20 140,12 C150,8 155,6 160,5",
  ];
  return (
    <div className="app">
      <div className="app__topp">
        <span className="app__avatar" />
        <span>{t.navn}</span>
      </div>
      <div className="app__graf">
        <small>{t.periode}</small>
        <strong>{t.endring}</strong>
        <svg viewBox="0 0 160 60" aria-hidden="true">
          <path d={kurver[variant % kurver.length]} fill="none" stroke="#3cbe69" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="app__rader">
        {t.rader.map((r) => (
          <div key={r.etikett}>
            <span>{r.etikett}</span>
            {r.verdi}
          </div>
        ))}
      </div>
      <p>{t.oppdateringer}</p>
      <ul className="app__liste">
        {t.handler.map((h) => (
          <li key={h}>
            <i />
            {h}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Telefon({ children }: { children: React.ReactNode }) {
  return (
    <div className="telefon" aria-hidden="true">
      <div className="telefon__skjerm">
        <span className="telefon__oy" />
        <div className="telefon__status">
          <span>9:41</span>
          <span>moal</span>
        </div>
        {children}
      </div>
    </div>
  );
}
