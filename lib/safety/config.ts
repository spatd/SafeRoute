export const SAFETY_WEIGHTS = {
  lighting: 0.30,
  riskZones: 0.25,
  cctv: 0.15,
  dogs: 0.10,
  traffic: 0.10,
  publicActivity: 0.10,
} as const;

export const SAFETY_DISTANCE_METERS = {
  lighting: 65,
  cctv: 85,
  dogs: 90,
  accidents: 100,
  riskZones: 130,
  safePois: 180,
} as const;
