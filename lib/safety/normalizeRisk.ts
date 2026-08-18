import { DENSITY_WEIGHT,HOTSPOT_WEIGHT,MIN_ROUTE_LENGTH_KM,UNKNOWN_DATE_WEIGHT } from "./riskConfig.ts";

export function recencyWeight(date?:string){
  if(!date)return UNKNOWN_DATE_WEIGHT;
  const timestamp=new Date(date).getTime();if(!Number.isFinite(timestamp))return UNKNOWN_DATE_WEIGHT;
  const months=Math.max(0,(Date.now()-timestamp)/(30.4375*24*60*60*1000));
  return months<=6?1:months<=12?.85:months<=24?.6:months<=36?.35:months<=60?.15:.05;
}

export function saturatingSafety(riskIndex:number,decay:number){
  return Math.max(0,Math.min(100,Math.round(100*Math.exp(-decay*Math.max(0,riskIndex)))));
}

export function exposurePerKm(weightedExposure:number,routeKm:number){return weightedExposure/Math.max(routeKm,MIN_ROUTE_LENGTH_KM);}
export function combinedRiskIndex(density:number,maxSegmentRisk:number,densityReference:number,hotspotReference:number){return density/densityReference*DENSITY_WEIGHT+maxSegmentRisk/hotspotReference*HOTSPOT_WEIGHT;}
