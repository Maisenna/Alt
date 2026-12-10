const STAGES = [
  {
    h: "Sensorene",
    p: "En Remote ID-mottaker og en radiomottaker leser det dronene sender. Kamera med AI og mikrofon finner droner som ikke sender noe. Radar kan kobles til.",
  },
  {
    h: "Den lokale serveren",
    p: "Slår funnene sammen til ett spor per drone. Info når den er langt unna, advarsel innenfor 1 km, alarm inne i sikringssonen eller når to ulike sensorer er enige.",
  },
  {
    h: "Vakten",
    p: "Ser kartet i kontrollrommet og hører alarmen. Ved alarm vises hvor piloten står. Vakten kan flytte folk i ly og ringe politiet.",
  },
];

/** Én flyt fra sensor til vakt, og hva som eventuelt sendes ut. */
export function Architecture() {
  return (
    <figure className="flow" aria-label="Fra sensor til vakt">
      <ol className="flow-steps">
        {STAGES.map((s) => (
          <li key={s.h}>
            <span className="flow-node brackets" aria-hidden="true" />
            <h3>{s.h}</h3>
            <p>{s.p}</p>
          </li>
        ))}
      </ol>
      <figcaption className="flow-note">
        Alt dette skjer på stedet, i deres eget nettverk. Rå lyd, video og radiosignaler blir der. Vil dere se anlegget på nett,
        sendes bare maskerte spor og varsler, kryptert, til en server i EU. Der vises pilotens posisjon avrundet til 500 m,
        unntatt ved alarm.
      </figcaption>
    </figure>
  );
}
