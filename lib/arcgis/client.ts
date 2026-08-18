import type { Coordinates } from "../../types/routing";

export type BBox = { west: number; south: number; east: number; north: number };
type GeoJsonFeature = { geometry?: { type?: string; coordinates?: unknown }; properties?: Record<string, unknown> };

export function bboxForRoute(route: Coordinates[], paddingMeters: number): BBox {
  const lngs=route.map(point=>point[0]),lats=route.map(point=>point[1]);
  const meanLat=lats.reduce((sum,value)=>sum+value,0)/Math.max(1,lats.length);
  const latPad=paddingMeters/111_320;
  const lngPad=paddingMeters/(111_320*Math.cos(meanLat*Math.PI/180));
  return {west:Math.min(...lngs)-lngPad,south:Math.min(...lats)-latPad,east:Math.max(...lngs)+lngPad,north:Math.max(...lats)+latPad};
}

export function bboxForRoutes(routes:Coordinates[][],paddingMeters:number):BBox{
  return bboxForRoute(routes.flat(),paddingMeters);
}

export function coordinatesOf(feature: GeoJsonFeature): Coordinates | null {
  const value=feature.geometry?.coordinates;
  if(feature.geometry?.type!=="Point"||!Array.isArray(value)||value.length<2)return null;
  const lng=Number(value[0]),lat=Number(value[1]);
  return Number.isFinite(lng)&&Number.isFinite(lat)&&Math.abs(lng)<=180&&Math.abs(lat)<=90?[lng,lat]:null;
}

export async function queryArcGisGeoJson(url:string,outFields:string,pageSize:number,bbox:BBox,signal?:AbortSignal){
  const features:GeoJsonFeature[]=[];
  for(let offset=0,page=0;page<100;page++,offset+=pageSize){
    const params=new URLSearchParams({where:"1=1",outFields,returnGeometry:"true",f:"geojson",outSR:"4326",geometry:`${bbox.west},${bbox.south},${bbox.east},${bbox.north}`,geometryType:"esriGeometryEnvelope",inSR:"4326",spatialRel:"esriSpatialRelIntersects",resultOffset:String(offset),resultRecordCount:String(pageSize),orderByFields:"objectid ASC"});
    const response=await fetch(`${url}?${params}`,{signal,headers:{Accept:"application/geo+json, application/json"}});
    if(!response.ok)throw new Error(`ArcGIS request failed (${response.status})`);
    const payload=await response.json() as {features?:GeoJsonFeature[];error?:{message?:string}};
    if(payload.error)throw new Error(payload.error.message??"ArcGIS returned an error");
    const batch=Array.isArray(payload.features)?payload.features:[];features.push(...batch);
    if(batch.length<pageSize)return features;
  }
  throw new Error("ArcGIS pagination limit exceeded");
}
