import type { DirectionResult } from "@2gis/mapgl-directions";
import type { CandidateRoute,Coordinates } from "../../types/routing";
import { toSafeRoutePath } from "./routing.ts";
import { deduplicateRoutes } from "../safety/compareRoutes.ts";

const ENDPOINT="https://routing.api.2gis.com/routing/7.0.0/global";

async function requestRoutes(apiKey:string,origin:Coordinates,destination:Coordinates,signal?:AbortSignal,alternative?:number){
  const body:Record<string,unknown>={points:[{type:"walking",lon:origin[0],lat:origin[1]},{type:"walking",lon:destination[0],lat:destination[1]}],transport:"walking",output:"detailed",locale:"ru"};
  if(alternative!==undefined)body.alternative=alternative;
  const response=await fetch(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}`,{method:"POST",headers:{"Content-Type":"application/json"},signal,body:JSON.stringify(body)});
  if(!response.ok)throw new Error(`2GIS Routing API returned ${response.status}`);
  const payload=await response.json() as {status?:string;message?:string|null;result?:DirectionResult[]};
  if(payload.status!=="OK"||!payload.result?.length)throw new Error(payload.message||"No pedestrian routes returned");
  return payload.result;
}

function normalize(results:DirectionResult[],origin:Coordinates,destination:Coordinates){
  return deduplicateRoutes(results.flatMap((result,index)=>{const path=toSafeRoutePath(result,origin,destination);if(path.geometry.length<2)return [];return [{id:result.route_id||result.id||`route-${index}`,geometry:path.geometry,distanceMeters:result.total_distance,durationSeconds:result.total_duration}];}));
}

export async function fetchCandidateRoutes(apiKey:string,origin:Coordinates,destination:Coordinates,signal?:AbortSignal):Promise<CandidateRoute[]>{
  try{return normalize(await requestRoutes(apiKey,origin,destination,signal,2),origin,destination);}
  catch(error){if((error as Error).name==="AbortError")throw error;return normalize(await requestRoutes(apiKey,origin,destination,signal),origin,destination);}
}
