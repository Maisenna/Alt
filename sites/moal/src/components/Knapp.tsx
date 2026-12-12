import { Rull } from "./Rull";
import { Pil } from "./Ikon";

type Props = {
  tekst: string;
  storrelse?: "m" | "l" | "xl";
  href?: string;
  venteliste?: boolean;
  className?: string;
};

// Glassknapp med rulletekst og pil-ikon. venteliste=true åpner ventelisten (se Venteliste.tsx).
export function Knapp({ tekst, storrelse, href, venteliste, className = "" }: Props) {
  const klasse = `knapp${storrelse ? ` knapp--${storrelse}` : ""} ${className}`.trim();
  const innhold = (
    <>
      <Rull tekst={tekst} />
      <span className="knapp__ikon" aria-hidden="true">
        <Pil />
      </span>
    </>
  );
  if (href) {
    return (
      <a className={klasse} href={href}>
        {innhold}
      </a>
    );
  }
  return (
    <button type="button" className={klasse} data-venteliste={venteliste ? "" : undefined}>
      {innhold}
    </button>
  );
}
