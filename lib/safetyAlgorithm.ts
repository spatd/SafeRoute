export type SafetyFactors = { lighting:number; cctv:number; dangerSafety:number; dogSafety:number; trafficSafety:number; publicActivity:number; emergencyAccess:number; isolation?:number };
export type TimePeriod = "morning"|"day"|"evening"|"night";
const weights:Record<TimePeriod,Record<keyof SafetyFactors,number>>={
  morning:{lighting:.15,cctv:.15,dangerSafety:.22,dogSafety:.12,trafficSafety:.15,publicActivity:.15,emergencyAccess:.06,isolation:0},
  day:{lighting:.1,cctv:.15,dangerSafety:.25,dogSafety:.12,trafficSafety:.18,publicActivity:.14,emergencyAccess:.06,isolation:0},
  evening:{lighting:.25,cctv:.2,dangerSafety:.2,dogSafety:.1,trafficSafety:.1,publicActivity:.1,emergencyAccess:.05,isolation:0},
  night:{lighting:.3,cctv:.22,dangerSafety:.18,dogSafety:.08,trafficSafety:.07,publicActivity:.07,emergencyAccess:.05,isolation:.03},
};
export function scoreSegment(f:SafetyFactors,time:TimePeriod="evening"){
  const base=(Object.keys(weights[time]) as (keyof SafetyFactors)[]).reduce((sum,key)=>sum+(f[key]??100)*weights[time][key],0);
  const lowest=Math.min(...Object.values(f).filter((v):v is number=>typeof v==="number"));
  return Math.round(Math.max(0,Math.min(100,base-(lowest<40?(40-lowest)*.35:0))));
}
export function scoreRoute(segments:SafetyFactors[],time:TimePeriod="evening"){
  const scores=segments.map(s=>scoreSegment(s,time));
  const mean=scores.reduce((a,b)=>a+b,0)/scores.length;
  const worst=Math.min(...scores);
  return Math.round(mean*.8+worst*.2);
}
