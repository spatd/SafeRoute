import type { Coordinates } from "./routing";
export type CrimeSeverity=0|1|2|3|4;
export type CrimeEvent={id:number;coordinates:Coordinates;year?:number;month?:number;type?:string;timePeriod?:number;severity:CrimeSeverity;date?:string;article?:string;street?:string;building?:string;weekday?:number};
export type AccidentEvent={id:number;coordinates:Coordinates;date?:string;type?:string;place?:string;district?:string;locality?:string;year?:number;month?:number};
export type SafetyDataStatus="idle"|"loading"|"available"|"unavailable";
export type RouteSafetyResult={
  score:number;crimeSafety:number;trafficSafety:number;
  crimeRiskDensity:number;accidentRiskDensity:number;
  weightedCrimeExposure:number;weightedAccidentExposure:number;
  maxSegmentRisk:number;highRiskSegmentCount:number;
  crime:{within25:number;within50:number;within100:number;within250:number;serious:number;especiallySerious:number};
  accidents:{within20:number;within50:number;within100:number;within200:number};
  explanations:string[];
  debug:{routeLengthMeters:number;rawCrimeCount:number;weightedCrimeExposure:number;crimeExposurePerKm:number;maxCrimeSegmentRisk:number;rawAccidentCount:number;weightedAccidentExposure:number;accidentExposurePerKm:number;maxAccidentSegmentRisk:number;crimeSafety:number;trafficSafety:number;finalSafety:number};
};
export type SafetyMapEvent={kind:"crime";event:CrimeEvent}|{kind:"accident";event:AccidentEvent};
export type NeighborhoodSafetyResult={score:number;crimeSafety:number;roadSafety:number;level:string;crimeCount:number;accidentCount:number;pedestrianAccidentCount:number;severityCounts:{undefined:number;minor:number;medium:number;serious:number;especiallySerious:number};crimeExposure:number;trafficExposure:number;observations:string[]};
