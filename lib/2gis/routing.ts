import type { DirectionResult } from "@2gis/mapgl-directions";
import type { Coordinates, SafeRoutePath } from "../../types/routing";

function parseLineString(wkt?: string): Coordinates[] {
  if (!wkt) return [];
  const match = wkt.match(/LINESTRING\s*(?:Z\s*)?\(([^)]+)\)/i);
  if (!match) return [];
  return match[1].split(",").flatMap((pair) => {
    const [longitude, latitude] = pair.trim().split(/\s+/).map(Number);
    return Number.isFinite(longitude) && Number.isFinite(latitude)
      ? ([[longitude, latitude]] as Coordinates[])
      : [];
  });
}

function appendGeometry(target: Coordinates[], wkt?: string) {
  for (const point of parseLineString(wkt)) {
    const previous = target[target.length - 1];
    if (!previous || previous[0] !== point[0] || previous[1] !== point[1]) target.push(point);
  }
}

export function toSafeRoutePath(
  result: DirectionResult,
  origin: Coordinates,
  destination: Coordinates,
): SafeRoutePath {
  const geometry: Coordinates[] = [];
  appendGeometry(geometry, result.begin_pedestrian_path?.geometry.selection);
  for (const maneuver of result.maneuvers ?? []) {
    for (const section of maneuver.outcoming_path?.geometry ?? []) appendGeometry(geometry, section.selection);
  }
  appendGeometry(geometry, result.end_pedestrian_path?.geometry.selection);

  return {
    origin,
    destination,
    geometry,
    distance: Number.isFinite(result.total_distance) ? result.total_distance : undefined,
    duration: Number.isFinite(result.total_duration) ? result.total_duration : undefined,
  };
}

export function isCoordinates(value: number[]): value is Coordinates {
  return value.length >= 2 && value.every((item, index) => index > 1 || Number.isFinite(item));
}
