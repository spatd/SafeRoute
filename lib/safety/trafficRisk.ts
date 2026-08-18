import type { Coordinates } from "../../types/routing";
import type { AccidentEvent } from "../../types/safetyData";
import { lineLengthMeters,pointToPolylineDistanceMeters,routeSegments } from "./geo.ts";
import { combinedRiskIndex,exposurePerKm,recencyWeight,saturatingSafety } from "./normalizeRisk.ts";
import { ACCIDENT_DISTANCE_BANDS,MIN_ROUTE_LENGTH_KM,SEGMENT_LENGTH_METERS,TRAFFIC_DECAY,TRAFFIC_DENSITY_REFERENCE,TRAFFIC_HOTSPOT_REFERENCE } from "./riskConfig.ts";

const distanceWeight=(distance:number)=>ACCIDENT_DISTANCE_BANDS.find(band=>distance<=band.max)?.weight??0;
const pedestrianWeight=(type?:string)=>type?.toLowerCase().includes("пешеход")?1.35:type?.toLowerCase().includes("велосипед")?1.15:1;
const eventWeight=(event:AccidentEvent,distance:number)=>distanceWeight(distance)*recencyWeight(event.date)*pedestrianWeight(event.type);

export function scoreTrafficRisk(route:Coordinates[],events:AccidentEvent[],distanceMeters?:number){
  const relevant=events.map(event=>({event,distance:pointToPolylineDistanceMeters(event.coordinates,route)})).filter(item=>item.distance<=200);
  const weightedExposure=relevant.reduce((sum,item)=>sum+eventWeight(item.event,item.distance),0);
  const routeKm=Math.max((distanceMeters??lineLengthMeters(route))/1000,MIN_ROUTE_LENGTH_KM);
  const riskDensity=exposurePerKm(weightedExposure,routeKm);
  const segmentRisks=routeSegments(route,SEGMENT_LENGTH_METERS).map(segment=>events.reduce((sum,event)=>{const distance=pointToPolylineDistanceMeters(event.coordinates,segment);return sum+(distance<=200?eventWeight(event,distance):0);},0));
  const averageSegmentRisk=segmentRisks.length?segmentRisks.reduce((a,b)=>a+b,0)/segmentRisks.length:0;
  const maxSegmentRisk=segmentRisks.length?Math.max(...segmentRisks):0;
  const highRiskSegmentCount=segmentRisks.filter(value=>value>=TRAFFIC_HOTSPOT_REFERENCE).length;
  const riskIndex=combinedRiskIndex(riskDensity,maxSegmentRisk,TRAFFIC_DENSITY_REFERENCE,TRAFFIC_HOTSPOT_REFERENCE);
  const safety=saturatingSafety(riskIndex,TRAFFIC_DECAY);
  return {safety,riskIndex,weightedExposure,riskDensity,averageSegmentRisk,maxSegmentRisk,highRiskSegmentCount,segmentRisks,relevant,stats:{within20:relevant.filter(x=>x.distance<=20).length,within50:relevant.filter(x=>x.distance<=50).length,within100:relevant.filter(x=>x.distance<=100).length,within200:relevant.length}};
}
