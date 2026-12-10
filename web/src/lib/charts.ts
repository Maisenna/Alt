/** Små hjelpere til diagrammene. */

export function linearScale(domain: [number, number], range: [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  return (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

/** Tall med norsk desimalkomma. */
export function decimal(v: number, digits = 3): string {
  return v.toFixed(digits).replace(".", ",");
}

/** Indeksen til det første største tallet. */
export function argmax(xs: number[]): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) if (xs[i] > xs[best]) best = i;
  return best;
}
