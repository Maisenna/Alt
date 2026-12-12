import { legender } from "@/content/side";
import { Knapp } from "./Knapp";

// Endeløst bånd med fiktive investorlegender (navn og portretter er PLASSHOLDER).
export function Legender() {
  const rad = (skjult: boolean) => (
    <div className="legender__rad" aria-hidden={skjult || undefined}>
      {legender.navn.map((l) => (
        <span key={l.navn} style={{ display: "contents" }}>
          <span className="legender__bilde">
            <picture>
              <source srcSet={`/bilder/${l.bilde}.avif`} type="image/avif" />
              <img src={`/bilder/${l.bilde}.webp`} alt={skjult ? "" : `Fictional portrait of ${l.navn}`} loading="lazy" width={400} height={326} />
            </picture>
          </span>
          <span className="legender__navn">{l.navn}</span>
        </span>
      ))}
    </div>
  );
  return (
    <section id="legender" className="legender" aria-labelledby="legender-tittel">
      <div className="legender__topp">
        <h2 id="legender-tittel" className="oyenbryn">
          {legender.oyenbryn}
        </h2>
        <span className="pille">{legender.merke}</span>
      </div>
      <div className="legender__band">
        <div className="legender__spor">
          {rad(false)}
          {rad(true)}
        </div>
      </div>
      <div className="legender__bunn">
        <p className="t-body-l">{legender.tekst}</p>
        <Knapp tekst={legender.knapp} storrelse="l" venteliste />
      </div>
    </section>
  );
}
