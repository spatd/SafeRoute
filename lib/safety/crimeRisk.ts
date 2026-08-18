import type { Coordinates } from "../../types/routing";
import type { CrimeEvent } from "../../types/safetyData";
import { lineLengthMeters,pointToPolylineDistanceMeters,routeSegments } from "./geo.ts";
import { combinedRiskIndex,exposurePerKm,recencyWeight,saturatingSafety } from "./normalizeRisk.ts";
import { CRIME_DECAY,CRIME_DENSITY_REFERENCE,CRIME_DISTANCE_BANDS,CRIME_HOTSPOT_REFERENCE,CRIME_SEVERITY_WEIGHTS,MIN_ROUTE_LENGTH_KM,SEGMENT_LENGTH_METERS } from "./riskConfig.ts";

const distanceWeight=(distance:number)=>CRIME_DISTANCE_BANDS.find(band=>distance<=band.max)?.weight??0;
const eventWeight=(event:CrimeEvent,distance:number)=>distanceWeight(distance)*CRIME_SEVERITY_WEIGHTS[event.severity]*recencyWeight(event.date);

export function scoreCrimeRisk(route:Coordinates[],events:CrimeEvent[],distanceMeters?:number){
  const relevant=events.map(event=>({event,distance:pointToPolylineDistanceMeters(event.coordinates,route)})).filter(item=>item.distance<=250);
  const weightedExposure=relevant.reduce((sum,item)=>sum+eventWeight(item.event,item.distance),0);
  const routeKm=Math.max((distanceMeters??lineLengthMeters(route))/1000,MIN_ROUTE_LENGTH_KM);
  const riskDensity=exposurePerKm(weightedExposure,routeKm);
  const segmentRisks=routeSegments(route,SEGMENT_LENGTH_METERS).map(segment=>events.reduce((sum,event)=>{const distance=pointToPolylineDistanceMeters(event.coordinates,segment);return sum+(distance<=250?eventWeight(event,distance):0);},0));
  const averageSegmentRisk=segmentRisks.length?segmentRisks.reduce((a,b)=>a+b,0)/segmentRisks.length:0;
  const maxSegmentRisk=segmentRisks.length?Math.max(...segmentRisks):0;
  const highRiskSegmentCount=segmentRisks.filter(value=>value>=CRIME_HOTSPOT_REFERENCE).length;
  const riskIndex=combinedRiskIndex(riskDensity,maxSegmentRisk,CRIME_DENSITY_REFERENCE,CRIME_HOTSPOT_REFERENCE);
  const safety=saturatingSafety(riskIndex,CRIME_DECAY);
  return {safety,riskIndex,weightedExposure,riskDensity,averageSegmentRisk,maxSegmentRisk,highRiskSegmentCount,segmentRisks,relevant,stats:{within25:relevant.filter(x=>x.distance<=25).length,within50:relevant.filter(x=>x.distance<=50).length,within100:relevant.filter(x=>x.distance<=100).length,within250:relevant.length,serious:relevant.filter(x=>x.event.severity===3).length,especiallySerious:relevant.filter(x=>x.event.severity===4).length}};
}
