"use client";

import { useEffect, useRef, useState } from "react";
import type { Scenario } from "@/lib/types";
import { PlanMap } from "./PlanMap";

/** PlanMap som måler sin egen bredde, slik at teksten i kartet er lesbar også på mobil. */
export function MapView(props: { scenario: Scenario; t: number; radius: number; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState<number | undefined>(undefined);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref}>
      <PlanMap {...props} widthPx={w} />
    </div>
  );
}
