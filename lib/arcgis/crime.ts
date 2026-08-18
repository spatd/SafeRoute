import type { CrimeEvent, CrimeSeverity } from "../../types/safetyData";
import { coordinatesOf } from "./client";

const text=(value:unknown)=>typeof value==="string"&&value.trim()?value.trim():undefined;
const number=(value:unknown)=>Number.isFinite(Number(value))?Number(value):undefined;
const date=(value:unknown)=>{const timestamp=number(value);return timestamp?new Date(timestamp).toISOString():text(value);};

export function normalizeCrimeFeatures(features: Parameters<typeof coordinatesOf>[0][]):CrimeEvent[]{
  return features.flatMap(feature=>{
    const coordinates=coordinatesOf(feature),p=feature.properties??{},id=number(p.objectid);
    if(!coordinates||id===undefined)return [];
    const rawSeverity=number(p.hard_code)??0;
    const severity=Math.max(0,Math.min(4,rawSeverity)) as CrimeSeverity;
    return [{id,coordinates,year:number(p.yr),month:number(p.period),type:text(p.crime_code),timePeriod:number(p.time_period),severity,date:date(p.dat_sover),article:text(p.stat),street:text(p.fz1r18p5),building:text(p.fz1r18p6),weekday:number(p.weekday)}];
  });
}
