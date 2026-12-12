"use client";
import { useEffect, useState } from "react";
import { startRulling } from "./rulling";

// Små streker ved høyre kant som viser hvor langt ned på siden du er (dekorasjon, skjult for skjermlesere).
const ANTALL = 14;

export function Fremdrift() {
  const [aktiv, setAktiv] = useState(0);
  useEffect(() => {
    const { ScrollTrigger } = startRulling();
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (s) => setAktiv(Math.min(ANTALL - 1, Math.floor(s.progress * ANTALL))),
    });
    return () => st.kill();
  }, []);
  return (
    <div className="fremdrift" aria-hidden="true">
      {Array.from({ length: ANTALL }, (_, i) => (
        <span key={i} className={i === aktiv ? "er-aktiv" : ""} />
      ))}
    </div>
  );
}
