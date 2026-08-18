import type { CandidateRoute } from "../../types/routing";
import { pointToPolylineDistanceMeters,resampleRoute } from "./geo.ts";
import { BALANCED_WEIGHTS,DUPLICATE_OVERLAP_THRESHOLD,MAX_SAFEST_DURATION_RATIO } from "./riskConfig.ts";

function directionalOverlap(a:CandidateRoute,b:CandidateRoute){const points=resampleRoute(a.geometry,80);return points.length?points.filter(point=>pointToPolylineDistanceMeters(point,b.geometry)<=35).length/points.length:0;}
export function geometryOverlap(a:CandidateRoute,b:CandidateRoute){return (directionalOverlap(a,b)+directionalOverlap(b,a))/2;}
export function deduplicateRoutes(routes:CandidateRoute[]){
  const unique:CandidateRoute[]=[];
  for(const route of [...routes].sort((a,b)=>a.durationSeconds-b.durationSeconds))if(!unique.some(existing=>geometryOverlap(route,existing)>=DUPLICATE_OVERLAP_THRESHOLD))unique.push(route);
  return unique.slice(0,4);
}

export type RouteRole="fastest"|"safest"|"balanced"|"alternative"|"current";
export function compareAnalyzedRoutes(routes:CandidateRoute[]){
  if(!routes.length)return {fastestId:null,safestId:null,balancedId:null,roles:new Map<string,RouteRole>()};
  const fastest=routes.reduce((best,item)=>item.durationSeconds<best.durationSeconds?item:best,routes[0]);
  const eligible=routes.filter(route=>route.durationSeconds<=fastest.durationSeconds*MAX_SAFEST_DURATION_RATIO&&route.safetyScore!==undefined);
  const safest=(eligible.length?eligible:routes).reduce((best,item)=>(item.safetyScore??-1)>(best.safetyScore??-1)?item:best,(eligible.length?eligible:routes)[0]);
  let balanced:CandidateRoute|null=null;
  if(routes.length>=3){const minSafety=Math.min(...routes.map(r=>r.safetyScore??0)),maxSafety=Math.max(...routes.map(r=>r.safetyScore??0)),maxDuration=Math.max(...routes.map(r=>r.durationSeconds));const candidates=routes.filter(r=>r.id!==fastest.id&&r.id!==safest.id);balanced=candidates.reduce<CandidateRoute|null>((best,item)=>{const utility=((item.safetyScore??0)-minSafety)/Math.max(1,maxSafety-minSafety)*BALANCED_WEIGHTS.safety+(maxDuration-item.durationSeconds)/Math.max(1,maxDuration-fastest.durationSeconds)*BALANCED_WEIGHTS.time;const bestUtility=best?((best.safetyScore??0)-minSafety)/Math.max(1,maxSafety-minSafety)*BALANCED_WEIGHTS.safety+(maxDuration-best.durationSeconds)/Math.max(1,maxDuration-fastest.durationSeconds)*BALANCED_WEIGHTS.time:-1;return utility>bestUtility?item:best;},null);}
  const roles=new Map<string,RouteRole>();for(const route of routes)roles.set(route.id,"alternative");
  if(routes.length===1)roles.set(routes[0].id,"current");else {roles.set(fastest.id,"fastest");roles.set(safest.id,"safest");if(balanced)roles.set(balanced.id,"balanced");}
  return {fastestId:fastest.id,safestId:safest.id,balancedId:balanced?.id??null,roles};
}
