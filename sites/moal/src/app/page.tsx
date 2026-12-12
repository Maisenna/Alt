import { Bunn } from "@/components/Bunn";
import { Faq } from "@/components/Faq";
import { Fremdrift } from "@/components/Fremdrift";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Historier } from "@/components/Historier";
import { Kapital } from "@/components/Kapital";
import { Laster } from "@/components/Laster";
import { Legender } from "@/components/Legender";
import { Steg } from "@/components/Steg";
import { Tall } from "@/components/Tall";
import { Venteliste } from "@/components/Venteliste";

// Samme rekkefølge som referansen: hero, steg-film, lys del (kapital, historier, tall, legender, FAQ), bunn med footer.
export default function Side() {
  return (
    <>
      <Laster />
      <Header />
      <Fremdrift />
      <main id="innhold">
        <Hero />
        <Steg />
        <div className="lys" data-theme="light">
          <Kapital />
          <Historier />
          <Tall />
          <Legender />
          <Faq />
        </div>
        <Bunn />
      </main>
      <Venteliste />
    </>
  );
}
