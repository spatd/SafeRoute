import type { Coordinates } from "../../types/routing";
import type { AccidentEvent,CrimeEvent,NeighborhoodSafetyResult } from "../../types/safetyData";
import { distanceMeters } from "./geo.ts";
import { recencyWeight,saturatingSafety } from "./normalizeRisk.ts";
import { CRIME_SEVERITY_WEIGHTS,FINAL_WEIGHTS } from "./riskConfig.ts";

export const NEIGHBORHOOD_RADIUS_METERS=1000;
const CRIME_AREA_REFERENCE=55,TRAFFIC_AREA_REFERENCE=16,AREA_DECAY=.5;
const areaWeight=(distance:number)=>distance<=250?1:distance<=500?.7:distance<=750?.35:distance<=1000?.12:0;
const pedestrianWeight=(type?:string)=>type?.toLowerCase().includes("пешеход")?1.35:type?.toLowerCase().includes("велосипед")?1.15:1;
const level=(score:number)=>score>=85?"Очень безопасно":score>=70?"Безопасно":score>=50?"Средний риск":score>=30?"Повышенный риск":"Высокий риск";

export function analyzeNeighborhood(center:Coordinates,crimeEvents:CrimeEvent[],accidentEvents:AccidentEvent[]):NeighborhoodSafetyResult{
  const crimes=crimeEvents.map(event=>({event,distance:distanceMeters(center,event.coordinates)})).filter(item=>item.distance<=NEIGHBORHOOD_RADIUS_METERS);
  const accidents=accidentEvents.map(event=>({event,distance:distanceMeters(center,event.coordinates)})).filter(item=>item.distance<=NEIGHBORHOOD_RADIUS_METERS);
  const crimeExposure=crimes.reduce((sum,item)=>sum+areaWeight(item.distance)*CRIME_SEVERITY_WEIGHTS[item.event.severity]*recencyWeight(item.event.date),0);
  const trafficExposure=accidents.reduce((sum,item)=>sum+areaWeight(item.distance)*recencyWeight(item.event.date)*pedestrianWeight(item.event.type),0);
  const crimeSafety=saturatingSafety(crimeExposure/CRIME_AREA_REFERENCE,AREA_DECAY),roadSafety=saturatingSafety(trafficExposure/TRAFFIC_AREA_REFERENCE,AREA_DECAY);
  const score=Math.round(crimeSafety*FINAL_WEIGHTS.crime+roadSafety*FINAL_WEIGHTS.traffic);
  const serious=crimes.filter(item=>item.event.severity===3).length,especiallySerious=crimes.filter(item=>item.event.severity===4).length,pedestrianAccidents=accidents.filter(item=>pedestrianWeight(item.event.type)>1).length;
  const observations=[especiallySerious===0?"✓ Нет особо тяжких преступлений в радиусе 1 км":`⚠ Особо тяжких преступлений в радиусе: ${especiallySerious}`,serious===0?"✓ Тяжкие преступления рядом не зарегистрированы":`⚠ Тяжких преступлений в радиусе: ${serious}`,pedestrianAccidents===0?"✓ ДТП с пешеходами рядом не найдено":`⚠ ДТП с пешеходами и велосипедистами: ${pedestrianAccidents}`];
  const severityCounts={undefined:crimes.filter(x=>x.event.severity===0).length,minor:crimes.filter(x=>x.event.severity===1).length,medium:crimes.filter(x=>x.event.severity===2).length,serious,especiallySerious};
  return {score,crimeSafety,roadSafety,level:level(score),crimeCount:crimes.length,accidentCount:accidents.length,pedestrianAccidentCount:pedestrianAccidents,severityCounts,crimeExposure,trafficExposure,observations};
}
