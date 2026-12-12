import { skala, type Trinn } from "@/content/side";

const tekstFor = (trinn: Trinn) => {
  const s = skala[trinn];
  return trinn === 0 ? "Kaldt kull" : `${s.temp}, ${s.navn.toLowerCase()}`;
};

/** Temperaturmerket øverst i hver seksjon: seks små felt, der seksjonens trinn er markert. */
export function Temperatur({ trinn, tekst }: { trinn: Trinn; tekst?: string }) {
  return (
    <p className="temperatur">
      <span className="temperatur-felt" aria-hidden="true">
        {skala.map((s) => (
          <i key={s.trinn} data-her={s.trinn === trinn ? "" : undefined} style={{ background: `var(--g${s.trinn})` }} />
        ))}
      </span>
      <span>{tekst ?? tekstFor(trinn)}</span>
    </p>
  );
}

/** Den store skalaen i heroen, med markøren som viser hvor varme glørne i bokstavene er. */
export function Glodeskala() {
  return (
    <figure className="glodeskala">
      <figcaption className="skjult">Glødeskalaen, fra kaldt kull til hvit glød:</figcaption>
      <div className="glodeskala-markor" data-glormaler="" aria-hidden="true">
        <span>
          Glørne nå: <span data-grader>ca. 700 °C</span>
        </span>
      </div>
      <div className="glodeskala-felt" aria-hidden="true">
        {skala.map((s) => (
          <i key={s.trinn} style={{ background: `var(--g${s.trinn})` }} />
        ))}
      </div>
      <ol className="glodeskala-navn">
        {skala.map((s) => (
          <li key={s.trinn}>
            <b>{s.navn}</b> {s.temp}
          </li>
        ))}
      </ol>
    </figure>
  );
}
