import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LoginForm } from "@/components/LoginForm";
import { IllustrationTag, Picture } from "@/components/Picture";

export const metadata: Metadata = {
  title: "Logg inn – droned",
  description: "For kunder: se ditt eget anlegg live.",
};

export default function LoggInnPage() {
  return (
    <>
      <Header current="/logg-inn" />
      <main id="innhold">
        <section className="section">
          <div className="spacer-l" />
          <div className="container login-grid">
            <div>
              <p className="eyebrow muted">For kunder</p>
              <h1 className="t-h2">Se ditt anlegg live.</h1>
              <p className="t-sub muted" style={{ marginBottom: 24 }}>
                Anleggsserveren hos dere sender kart og varsler hit. Lyd og video blir hos dere.
              </p>
              <LoginForm />
            </div>
            <figure className="scene">
              <Picture name="scene-kontrollrom" alt="Illustrasjon: en vakt i et kontrollrom ser på en planskisse av stadion." sizes="(min-width: 900px) 50vw, 100vw" />
              <figcaption>
                <IllustrationTag />
              </figcaption>
            </figure>
          </div>
          <div className="spacer-xl" />
        </section>
      </main>
      <Footer />
    </>
  );
}
