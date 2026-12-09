import type { Scenario } from "@/lib/types";

/** Hvor hver kontakt i kampdag-scenariet kommer fra. Navn på filer og tall leses fra scenariofila. */
export function contactSources(s: Scenario) {
  const c = s.contacts as Record<string, Record<string, Record<string, unknown> | number | string | null>>;
  const cam = (k: string) => (c[k]?.camera ?? {}) as Record<string, unknown>;
  const mic = (k: string) => (c[k]?.mic ?? {}) as Record<string, unknown>;
  return [
    {
      key: "A",
      title: "Lovlig hobbyflyging 1,5 km unna",
      text:
        "Remote ID-meldinger laget med vår koder og lest med vår mottaker, som gir samme bytes som referansebiblioteket opendroneid-core-c. Flyruten er laget for demoen.",
    },
    {
      key: "B",
      title: "Drone med Remote ID flyr inn over stadion",
      text: "Samme kilde som A. Flyruten er laget for demoen: fra sørvest, 12 m/s, rett over sikringssonen.",
    },
    {
      key: "C",
      title: "Drone som ikke sender ID (kamera og mikrofon)",
      text: `Kamera: den trente modellen kjørt på en ekte dronevideo den aldri har sett (${cam("C").video}, Halmstad-datasettet). Mikrofon: lydklippet ${mic("C").clip}, vurdert av en modell som er trent uten dette klippet. Kameraet mister dronen i noen sekunder. Når det finner den igjen, har den flyttet seg så langt at systemet lager et nytt spor, så samme drone vises en stund som to kontakter.`,
    },
    {
      key: "D",
      title: "Fugl foran kameraet",
      text: `Den trente modellen kjørt på en ekte fuglevideo den aldri har sett (${cam("D").video}, Halmstad-datasettet).`,
    },
    {
      key: "E",
      title: "Falsk lyd: støvsuger eller lignende",
      text: `Lydklippet ${mic("E").clip} fra ESC-50 (kategori «${mic("E").category}», ingen drone). Valgt fordi mikrofonen tror det er en drone. Det viser at mikrofonen alene bare gir advarsel.`,
    },
  ];
}
