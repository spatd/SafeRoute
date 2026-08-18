import { analyzeRouteSafety } from "../lib/safety/routeSafety.ts";

const key=process.env.NEXT_PUBLIC_2GIS_API_KEY;
const pairs=[
  {name:"short",a:[69.5907,42.3177],b:[69.5786,42.3227]},
  {name:"medium",a:[69.5907,42.3177],b:[69.615,42.335]},
  {name:"long",a:[69.5907,42.3177],b:[69.635,42.35]},
];
function parse(wkt){const match=wkt?.match(/LINESTRING\s*(?:Z\s*)?\(([^)]+)\)/i);return match?match[1].split(",").map(pair=>pair.trim().split(/\s+/).slice(0,2).map(Number)):[];}
function geometry(result){const points=[];const add=wkt=>{for(const point of parse(wkt)){const last=points.at(-1);if(!last||last[0]!==point[0]||last[1]!==point[1])points.push(point);}};add(result.begin_pedestrian_path?.geometry.selection);for(const maneuver of result.maneuvers??[])for(const section of maneuver.outcoming_path?.geometry??[])add(section.selection);add(result.end_pedestrian_path?.geometry.selection);return points;}
function bbox(line){const lng=line.map(p=>p[0]),lat=line.map(p=>p[1]),mean=lat.reduce((a,b)=>a+b,0)/lat.length,padLat=300/111320,padLng=300/(111320*Math.cos(mean*Math.PI/180));return {west:Math.min(...lng)-padLng,south:Math.min(...lat)-padLat,east:Math.max(...lng)+padLng,north:Math.max(...lat)+padLat};}
for(const pair of pairs){
  const response=await fetch(`https://routing.api.2gis.com/routing/7.0.0/global?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({points:[{type:"walking",lon:pair.a[0],lat:pair.a[1]},{type:"walking",lon:pair.b[0],lat:pair.b[1]}],transport:"walking",output:"detailed",locale:"ru",alternative:2})});
  const route=(await response.json()).result?.[0];if(!route)continue;const line=geometry(route),box=bbox(line),query=new URLSearchParams(Object.fromEntries(Object.entries(box).map(([k,v])=>[k,String(v)])));
  const [crime,accidents]=await Promise.all([fetch(`http://localhost:3001/api/safety/crime?${query}`).then(r=>r.json()),fetch(`http://localhost:3001/api/safety/accidents?${query}`).then(r=>r.json())]);
  const result=analyzeRouteSafety(line,crime.events??[],accidents.events??[],route.total_distance);
  const oldCrime=Math.round(100/(1+result.weightedCrimeExposure/18)),oldTraffic=Math.round(100/(1+result.weightedAccidentExposure/12));
  console.log(JSON.stringify({name:pair.name,distance:route.total_distance,duration:route.total_duration,crimeEvents:result.debug.rawCrimeCount,accidents:result.debug.rawAccidentCount,crimeDensity:+result.crimeRiskDensity.toFixed(1),accidentDensity:+result.accidentRiskDensity.toFixed(1),maxSegment:+result.maxSegmentRisk.toFixed(1),oldScore:Math.round(oldCrime*.65+oldTraffic*.35),newScore:result.score}));
}
