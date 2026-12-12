"use client";
import { useSyncExternalStore } from "react";

// Følger prefers-reduced-motion. På serveren antas full bevegelse; klienten bytter ved første rendring.
const sporring = "(prefers-reduced-motion: reduce)";
function abonner(cb: () => void) {
  const mq = window.matchMedia(sporring);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function useRedusert(): boolean {
  return useSyncExternalStore(
    abonner,
    () => window.matchMedia(sporring).matches,
    () => false,
  );
}
