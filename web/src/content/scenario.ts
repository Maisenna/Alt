import data from "./scenario.json";
import type { Scenario } from "@/lib/types";

/** Kampdag-scenariet, skrevet av scripts/export_scenario.py. */
export const scenario = data as unknown as Scenario;
