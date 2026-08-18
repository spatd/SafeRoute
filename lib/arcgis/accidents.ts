import type { AccidentEvent } from "../../types/safetyData";
import { coordinatesOf } from "./client";

const ACCIDENT_TYPES:Record<string,string>={"01":"Столкновение","02":"Опрокидывание","03":"Наезд на стоящее ТС","04":"Наезд на препятствие","05":"Наезд на пешехода","06":"Наезд на велосипедиста"};
const text=(value:unknown)=>typeof value==="string"&&value.trim()?value.trim():undefined;
const number=(value:unknown)=>Number.isFinite(Number(value))?Number(value):undefined;
const date=(value:unknown)=>{const timestamp=number(value);return timestamp?new Date(timestamp).toISOString():text(value);};

export function normalizeAccidentFeatures(features: Parameters<typeof coordinatesOf>[0][]):AccidentEvent[]{
  return features.flatMap(feature=>{
    const coordinates=coordinatesOf(feature),p=feature.properties??{},id=number(p.objectid);
    if(!coordinates||id===undefined)return [];
    const code=text(p.fd1r08p1);
    return [{id,coordinates,date:date(p.rta_date),type:code?(ACCIDENT_TYPES[code]??code):undefined,place:text(p.fd1r06p1),district:text(p.fd1r06p2),locality:text(p.fd1r06p3),year:number(p.yr),month:number(p.period)}];
  });
}
