/**
 * Tall til diagrammene under «Målte resultater». Kilde: docs/results/end_to_end.json (B_camera).
 * src/lib/charts.test.ts sjekker at tallene her er like som i fila.
 */

/** Drone-F1 på valideringsdata for hver terskel. Terskelen med høyest F1 brukes på testdataene. */
export const THRESHOLD_CURVE: { conf: number; f1: number }[] = [
  { conf: 0.05, f1: 0.611 },
  { conf: 0.1, f1: 0.741 },
  { conf: 0.15, f1: 0.779 },
  { conf: 0.2, f1: 0.796 },
  { conf: 0.25, f1: 0.803 },
  { conf: 0.3, f1: 0.808 },
  { conf: 0.35, f1: 0.797 },
  { conf: 0.4, f1: 0.758 },
  { conf: 0.45, f1: 0.664 },
  { conf: 0.5, f1: 0.529 },
  { conf: 0.55, f1: 0.37 },
  { conf: 0.6, f1: 0.171 },
  { conf: 0.65, f1: 0.017 },
  { conf: 0.7, f1: 0 },
  { conf: 0.75, f1: 0 },
  { conf: 0.8, f1: 0 },
  { conf: 0.85, f1: 0 },
  { conf: 0.9, f1: 0 },
];

export const CHOSEN_CONF = 0.3;

/** Bildenivå på testdataene (1468 bilder) med den valgte terskelen. Sortert fra høyest til lavest F1. */
export const CLASS_SCORES: { key: string; label: string; f1: number; precision: number; recall: number }[] = [
  { key: "drone", label: "Drone", f1: 0.78, precision: 0.761, recall: 0.801 },
  { key: "helicopter", label: "Helikopter", f1: 0.78, precision: 0.792, recall: 0.769 },
  { key: "airplane", label: "Fly", f1: 0.679, precision: 0.831, recall: 0.574 },
  { key: "bird", label: "Fugl", f1: 0.537, precision: 0.534, recall: 0.54 },
];

export const TEST_FRAMES = 1468;
