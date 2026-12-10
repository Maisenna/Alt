const SENSORS = ["Remote ID-mottaker", "Radiomottaker (DJI DroneID)", "Kamera med AI", "Mikrofon", "Radar (valgfri)"];

function Arrow({ label }: { label?: string }) {
  return (
    <div className="arch-arrow" aria-hidden={label ? undefined : true}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label && <span>{label}</span>}
    </div>
  );
}

/** Hvordan dataene går fra sensorene til vakten, og hva som eventuelt sendes ut. */
export function Architecture() {
  return (
    <figure className="arch" aria-labelledby="arch-cap">
      <div className="arch-site">
        <p className="arch-zone">På stedet, i deres eget nettverk</p>
        <div className="arch-row">
          <div className="arch-node">
            <h3>Sensorer</h3>
            <ul>
              {SENSORS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <Arrow label="Funn" />
          <div className="arch-node arch-main">
            <h3>Lokal server</h3>
            <ul>
              <li>Slår funn sammen til ett spor per drone</li>
              <li>Info, advarsel eller alarm</li>
              <li>Lagrer varsler i 30 dager</li>
            </ul>
          </div>
          <Arrow label="Spor og varsler" />
          <div className="arch-node">
            <h3>Dashbord i kontrollrommet</h3>
            <ul>
              <li>Kart, spor og alarmlyd</li>
              <li>Pilotens nøyaktige posisjon bare ved alarm</li>
            </ul>
          </div>
        </div>
        <p className="arch-keep">Rå lyd, video og radiosignaler blir på stedet.</p>
      </div>
      <div className="arch-out">
        <Arrow label="Valgfritt: bare maskerte spor og varsler, kryptert" />
        <div className="arch-node">
          <h3>droned på nett (EU)</h3>
          <ul>
            <li>Bare innloggede brukere fra deres anlegg</li>
            <li>Pilotens posisjon avrundet til 500 m, unntatt ved alarm</li>
          </ul>
        </div>
      </div>
      <figcaption id="arch-cap" className="chart-note">
        Systemet oppdager og varsler. Det stopper ikke droner. Uten nettkobling sendes ingenting ut.
      </figcaption>
    </figure>
  );
}
