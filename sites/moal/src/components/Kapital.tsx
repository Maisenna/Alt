import { kapital } from "@/content/side";
import { Avslor } from "./Avslor";
import { Info } from "./Ikon";
import { Telefon, TelefonApp } from "./TelefonApp";

// Lys seksjon: to påstander i venstre kolonne, app-mock i panel til høyre. Påstandene er PLASSHOLDER.
export function Kapital() {
  return (
    <section className="kapital" aria-labelledby="kapital-tittel">
      <div className="kapital__splitt">
        <div className="kapital__tekst">
          <div className="kapital__celle">
            <Avslor som="h2" id="kapital-tittel" className="t-h3">
              {kapital.tittel1}
            </Avslor>
          </div>
          <div className="kapital__celle">
            <Avslor som="p" className="t-h3">
              {kapital.tittel2}
            </Avslor>
            <p className="kapital__fotnote">{kapital.fotnote}</p>
          </div>
        </div>
        <div className="kapital__visuell">
          <div className="panel">
            <span className="pille panel__info">
              <Info />
              {kapital.info}
            </span>
            <Telefon>
              <TelefonApp />
            </Telefon>
          </div>
        </div>
      </div>
    </section>
  );
}
