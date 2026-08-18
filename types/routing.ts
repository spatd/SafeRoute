export type Coordinates = [longitude: number, latitude: number];

export type SafeRoutePath = {
  origin: Coordinates;
  destination: Coordinates;
  geometry: Coordinates[];
  distance?: number;
  duration?: number;
};

export type PlaceSuggestion = {
  id: string;
  name: string;
  address?: string;
  coordinates: Coordinates;
};

export type RouteSafetyFactors = {
  lighting: number;
  riskZones: number;
  cctv: number;
  dogs: number;
  traffic: number;
  publicActivity: number;
};

export type RouteSafetyAnalysis = {
  score: number;
  factors: RouteSafetyFactors;
  explanation: string[];
  observations: {
    nearbyLights: number;
    nearbyCctv: number;
    nearbyDogReports: number;
    nearbyAccidents: number;
    nearbyRiskZones: number;
    nearbySafePois: number;
  };
};

export type CandidateRoute = {
  id: string;
  geometry: Coordinates[];
  distanceMeters: number;
  durationSeconds: number;
  safetyScore?: number;
  safetyFactors?: RouteSafetyFactors;
  safetyAnalysis?: import("./safetyData").RouteSafetyResult;
};

export type RouteStatus = "idle" | "loading" | "success" | "error";

export type RouteSelection = {
  origin: Coordinates | null;
  destination: Coordinates | null;
};
