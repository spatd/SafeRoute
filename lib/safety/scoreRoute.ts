import accidents from "../../data/accidents.json";
import cctv from "../../data/cctv.json";
import dogs from "../../data/dogReports.json";
import lights from "../../data/lights.json";
import riskZones from "../../data/riskZones.json";
import services from "../../data/services.json";
import type { Coordinates, RouteSafetyAnalysis, RouteSafetyFactors } from "../../types/routing";
import { SAFETY_DISTANCE_METERS, SAFETY_WEIGHTS } from "./config";
import { routeNearPoint } from "./geo";
import { clampScore } from "./scoreSegment";

export function scoreRouteGeometry(geometry: Coordinates[]): RouteSafetyAnalysis {
  if (geometry.length < 2) throw new Error("Route geometry is required for safety scoring");
  const sampled = geometry.filter((_, index) => index % Math.max(1, Math.floor(geometry.length / 120)) === 0);
  const countNear = (points: Coordinates[], radius: number) => points.filter((point) => routeNearPoint(sampled, point, radius)).length;
  const nearbyLights = countNear(lights as Coordinates[], SAFETY_DISTANCE_METERS.lighting);
  const nearbyCctv = countNear(cctv as Coordinates[], SAFETY_DISTANCE_METERS.cctv);
  const nearbyDogItems = dogs.filter((item) => routeNearPoint(sampled, [item.lng,item.lat], SAFETY_DISTANCE_METERS.dogs));
  const nearbyDogReports = nearbyDogItems.reduce((sum,item) => sum + item.reports, 0);
  const nearbyAccidents = accidents.filter((item) => routeNearPoint(sampled, [item.lng,item.lat], SAFETY_DISTANCE_METERS.accidents)).length;
  const nearbyRiskZones = riskZones.filter((item) => routeNearPoint(sampled, [item.lng,item.lat], SAFETY_DISTANCE_METERS.riskZones)).length;
  const safePois: Coordinates[] = [...services.police,...services.hospitals].map((item) => [item.lng,item.lat]);
  const nearbySafePois = countNear(safePois, SAFETY_DISTANCE_METERS.safePois);
  const factors: RouteSafetyFactors = {
    lighting: clampScore(48 + nearbyLights * 4),
    riskZones: clampScore(100 - nearbyRiskZones * 17),
    cctv: clampScore(45 + nearbyCctv * 8),
    dogs: clampScore(100 - nearbyDogReports * 13),
    traffic: clampScore(100 - nearbyAccidents * 16),
    publicActivity: clampScore(52 + nearbySafePois * 12),
  };
  const score = clampScore((Object.keys(SAFETY_WEIGHTS) as (keyof RouteSafetyFactors)[]).reduce((sum,key) => sum + factors[key] * SAFETY_WEIGHTS[key],0));
  const explanation = [
    nearbyRiskZones === 0 ? "обходит все демо-зоны риска" : `рядом демо-зон риска: ${nearbyRiskZones}`,
    nearbyLights > 0 ? `рядом источников освещения: ${nearbyLights}` : "мало данных об освещении",
    nearbyCctv > 0 ? `рядом камер: ${nearbyCctv}` : "камеры рядом не отмечены",
    nearbyDogReports === 0 ? "нет сообщений о бродячих собаках" : `сообщений о собаках рядом: ${nearbyDogReports}`,
  ];
  return { score, factors, explanation, observations:{nearbyLights,nearbyCctv,nearbyDogReports,nearbyAccidents,nearbyRiskZones,nearbySafePois} };
}
