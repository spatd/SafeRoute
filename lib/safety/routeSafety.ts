import type { Coordinates } from "../../types/routing";
import type { AccidentEvent,CrimeEvent,RouteSafetyResult } from "../../types/safetyData";
import { lineLengthMeters } from "./geo.ts";
import { scoreCrimeRisk } from "./crimeRisk.ts";
import { scoreTrafficRisk } from "./trafficRisk.ts";
import { FINAL_WEIGHTS } from "./riskConfig.ts";

export function analyzeRouteSafety(route:Coordinates[],crimeEvents:CrimeEvent[],accidentEvents:AccidentEvent[],distanceMeters?:number):RouteSafetyResult{
  const length=distanceMeters??lineLengthMeters(route),crime=scoreCrimeRisk(route,crimeEvents,length),traffic=scoreTrafficRisk(route,accidentEvents,length);
  const score=Math.round(crime.safety*FINAL_WEIGHTS.crime+traffic.safety*FINAL_WEIGHTS.traffic),explanations:string[]=[];
  if(crime.stats.especiallySerious===0)explanations.push("✓ Нет особо тяжких событий ближе 250 м");else explanations.push(`⚠ Особо тяжких событий рядом: ${crime.stats.especiallySerious}`);
  explanations.push(crime.highRiskSegmentCount===0?"✓ Локальных crime-hotspot участков не выявлено":`⚠ Участков с высокой концентрацией преступлений: ${crime.highRiskSegmentCount}`);
  explanations.push(traffic.highRiskSegmentCount===0?"✓ Локальных ДТП-hotspot участков не выявлено":`⚠ Участков с высокой концентрацией ДТП: ${traffic.highRiskSegmentCount}`);
  return {score,crimeSafety:crime.safety,trafficSafety:traffic.safety,crimeRiskDensity:crime.riskDensity,accidentRiskDensity:traffic.riskDensity,weightedCrimeExposure:crime.weightedExposure,weightedAccidentExposure:traffic.weightedExposure,maxSegmentRisk:Math.max(crime.maxSegmentRisk,traffic.maxSegmentRisk),highRiskSegmentCount:crime.highRiskSegmentCount+traffic.highRiskSegmentCount,crime:crime.stats,accidents:traffic.stats,explanations,debug:{routeLengthMeters:length,rawCrimeCount:crime.relevant.length,weightedCrimeExposure:crime.weightedExposure,crimeExposurePerKm:crime.riskDensity,maxCrimeSegmentRisk:crime.maxSegmentRisk,rawAccidentCount:traffic.relevant.length,weightedAccidentExposure:traffic.weightedExposure,accidentExposurePerKm:traffic.riskDensity,maxAccidentSegmentRisk:traffic.maxSegmentRisk,crimeSafety:crime.safety,trafficSafety:traffic.safety,finalSafety:score}};
}
