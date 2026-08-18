import type { Coordinates } from "../../types/routing";

const RADIUS = 6371000;
export function distanceMeters(a: Coordinates, b: Coordinates) {
  const toRadians = (value: number) => value * Math.PI / 180;
  const dLat = toRadians(b[1] - a[1]);
  const dLon = toRadians(b[0] - a[0]);
  const lat1 = toRadians(a[1]);
  const lat2 = toRadians(b[1]);
  const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
  return 2 * RADIUS * Math.asin(Math.sqrt(h));
}

export function routeNearPoint(route: Coordinates[], point: Coordinates, threshold: number) {
  return pointToPolylineDistanceMeters(point,route) <= threshold;
}

export function pointToPolylineDistanceMeters(point:Coordinates,line:Coordinates[]){
  if(!line.length)return Infinity;
  if(line.length===1)return distanceMeters(point,line[0]);
  const referenceLat=point[1]*Math.PI/180;
  const project=([lng,lat]:Coordinates):[number,number]=>[
    (lng-point[0])*Math.PI/180*RADIUS*Math.cos(referenceLat),
    (lat-point[1])*Math.PI/180*RADIUS,
  ];
  let minimum=Infinity;
  for(let index=1;index<line.length;index++){
    const [ax,ay]=project(line[index-1]),[bx,by]=project(line[index]);
    const dx=bx-ax,dy=by-ay,lengthSquared=dx*dx+dy*dy;
    const t=lengthSquared===0?0:Math.max(0,Math.min(1,-(ax*dx+ay*dy)/lengthSquared));
    minimum=Math.min(minimum,Math.hypot(ax+t*dx,ay+t*dy));
  }
  return minimum;
}

export function lineLengthMeters(line:Coordinates[]){
  let total=0;for(let index=1;index<line.length;index++)total+=distanceMeters(line[index-1],line[index]);return total;
}

export function resampleRoute(line:Coordinates[],stepMeters=100):Coordinates[]{
  if(line.length<2)return [...line];
  const result:Coordinates[]=[line[0]];let carried=0,current=line[0];
  for(let index=1;index<line.length;index++){
    const target=line[index];let remaining=distanceMeters(current,target);
    while(carried+remaining>=stepMeters&&remaining>0){
      const ratio=(stepMeters-carried)/remaining;
      current=[current[0]+(target[0]-current[0])*ratio,current[1]+(target[1]-current[1])*ratio];
      result.push(current);remaining=distanceMeters(current,target);carried=0;
    }
    carried+=remaining;current=target;
  }
  const last=line[line.length-1],existing=result[result.length-1];
  if(existing[0]!==last[0]||existing[1]!==last[1])result.push(last);
  return result;
}

export function routeSegments(line:Coordinates[],stepMeters=100){
  const points=resampleRoute(line,stepMeters);return points.slice(1).map((point,index)=>[points[index],point] as Coordinates[]);
}
