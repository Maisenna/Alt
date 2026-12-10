/** Forklaringsvideo (36 s, uten lyd). Lages fra video/ i rotmappa med Remotion. */
export function ExplainerVideo() {
  return (
    <figure className="explainer">
      <div className="frame brackets" data-reveal>
      <video
        className="explainer-video"
        controls
        preload="none"
        playsInline
        poster="/video/forklaring-plakat.webp"
        width={1280}
        height={720}
        aria-describedby="forklaring-tekst"
      >
        <source src="/video/forklaring.mp4" type="video/mp4" />
        <source src="/video/forklaring.webm" type="video/webm" />
      </video>
      </div>
      <figcaption>
        <p className="chart-note">
          36 sekunder, uten lyd. Bildene er laget med AI og viser ikke ekte installasjoner. Kartet er forenklet.
        </p>
        <details className="chart-table" id="forklaring-tekst">
          <summary>Les videoen som tekst</summary>
          <ol className="explainer-text">
            <li>Kampdag. En drone nærmer seg stadion.</li>
            <li>Sensorer på taket: Remote ID, radio, kamera, mikrofon og radar.</li>
            <li>
              Kartet: Info når dronen er langt unna. Advarsel når den er innenfor 1 km. Alarm når den er inne i
              sikringssonen. Ved alarm vises også hvor piloten står.
            </li>
            <li>Vakten ser hvor dronen er, og ved alarm hvor piloten står.</li>
            <li>droned oppdager og varsler. Det stopper ikke droner. Rå lyd og video blir på stedet.</li>
          </ol>
        </details>
      </figcaption>
    </figure>
  );
}
