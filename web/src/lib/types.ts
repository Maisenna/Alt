/** Formatet som scripts/export_scenario.py skriver. Posisjoner er [nord, øst] i meter fra anleggets sentrum. */

export type Level = "NONE" | "INFO" | "WARNING" | "ALERT";
export type SensorType = "remote_id" | "rf_droneid" | "rf_spectrum" | "vision" | "acoustic" | "radar";
export type NE = [number, number];

export type Track = {
  id: number;
  level: Level;
  reasons: string[];
  drone_id: string | null;
  model: string | null;
  sensors: SensorType[];
  operator_id: string | null;
  emergency: boolean;
  pos: NE | null;
  alt_m: number | null;
  speed_ms: number | null;
  pilot: { pos: NE; precision_m: number } | null;
  bearings: { sensor_id: string; deg: number }[];
};

export type Frame = { t: number; tracks: Track[] };

export type Alert = { t: number; track_id: number; level: Level; reasons: string[] };

export type Sensor = { id: string; type: SensorType; pos: NE; heading_deg: number | null; fov_deg: number | null };

export type Scenario = {
  version: number;
  generated_by: string;
  site: { name: string; warning_radius_m: number; pilot_precision_m: number; zone: NE[]; sensors: Sensor[] };
  duration_s: number;
  contacts: Record<string, Record<string, unknown>>;
  alerts: Alert[];
  frames: Frame[];
};
