"use client";

import { useEffect, useRef } from "react";
import type { CandidateRoute, Coordinates, RouteSelection } from "../../types/routing";
import type { AccidentEvent, CrimeEvent, SafetyMapEvent } from "../../types/safetyData";
import { isCoordinates } from "../../lib/2gis/routing";

type MapInstance = import("@2gis/mapgl/types").Map;
type HtmlMarkerInstance = import("@2gis/mapgl/types").HtmlMarker;
type PolylineInstance = import("@2gis/mapgl/types").Polyline;
type CircleMarkerInstance = import("@2gis/mapgl/types").CircleMarker;
type CircleInstance = import("@2gis/mapgl/types").Circle;
type MapGL = Awaited<ReturnType<typeof import("@2gis/mapgl")["load"]>>;

type Props = {
  selection: RouteSelection;
  candidates: CandidateRoute[];
  selectedRouteId: string | null;
  onSelectionChange: (selection: RouteSelection, source: "map") => void;
  onSelectedRouteChange: (id: string) => void;
  onMapError: (message: string) => void;
  crimeEvents: CrimeEvent[];
  accidentEvents: AccidentEvent[];
  showCrime: boolean;
  showAccidents: boolean;
  onSafetyEventClick: (event: SafetyMapEvent) => void;
  neighborhoodCenter: Coordinates | null;
  clickMode: "route" | "neighborhood";
  onNeighborhoodClick: (coordinates: Coordinates) => void;
};

const SHYMKENT_CENTER: Coordinates = [69.5869, 42.3155];

export default function TwoGisMap({ selection, candidates, selectedRouteId, onSelectionChange, onSelectedRouteChange, onMapError, crimeEvents, accidentEvents, showCrime, showAccidents, onSafetyEventClick, neighborhoodCenter, clickMode, onNeighborhoodClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const mapglRef = useRef<MapGL | null>(null);
  const markersRef = useRef<HtmlMarkerInstance[]>([]);
  const linesRef = useRef<PolylineInstance[]>([]);
  const safetyMarkersRef = useRef<CircleMarkerInstance[]>([]);
  const neighborhoodCircleRef = useRef<CircleInstance|null>(null);
  const neighborhoodMarkerRef = useRef<CircleMarkerInstance|null>(null);
  const selectionRef = useRef(selection);
  const clickModeRef = useRef(clickMode);
  const neighborhoodClickRef = useRef(onNeighborhoodClick);
  const mountedRef = useRef(false);

  useEffect(() => { selectionRef.current = selection; }, [selection]);
  useEffect(()=>{clickModeRef.current=clickMode;neighborhoodClickRef.current=onNeighborhoodClick;},[clickMode,onNeighborhoodClick]);

  useEffect(() => {
    if (mountedRef.current || !containerRef.current) return;
    mountedRef.current = true;
    let disposed = false;
    const apiKey = process.env.NEXT_PUBLIC_2GIS_API_KEY;
    if (!apiKey) { onMapError("2GIS API key is not configured"); return; }
    (async () => {
      try {
        const { load } = await import("@2gis/mapgl");
        const mapgl = await load();
        if (disposed || !containerRef.current) return;
        mapglRef.current = mapgl;
        const map = new mapgl.Map(containerRef.current,{center:SHYMKENT_CENTER,zoom:13,key:apiKey,enableTrackResize:true,copyright:"bottomRight"});
        mapRef.current = map;
        map.on("click",(event) => {
          if (!isCoordinates(event.lngLat)) return;
          const point:Coordinates=[event.lngLat[0],event.lngLat[1]];
          if(clickModeRef.current==="neighborhood"){neighborhoodClickRef.current(point);return;}
          const current=selectionRef.current;
          const next:RouteSelection=current.origin&&!current.destination?{origin:current.origin,destination:point}:{origin:point,destination:null};
          onSelectionChange(next,"map");
        });
      } catch (error) {
        if (!disposed) { onMapError("Не удалось загрузить карту 2GIS"); if(process.env.NODE_ENV==="development") console.error("2GIS MapGL initialization failed",error); }
      }
    })();
    return () => {disposed=true;markersRef.current.forEach(m=>m.destroy());linesRef.current.forEach(l=>l.destroy());safetyMarkersRef.current.forEach(m=>m.destroy());neighborhoodCircleRef.current?.destroy();neighborhoodMarkerRef.current?.destroy();mapRef.current?.destroy();mapRef.current=null;mapglRef.current=null;mountedRef.current=false;};
  }, []);

  useEffect(() => {
    const map=mapRef.current,mapgl=mapglRef.current;if(!map||!mapgl)return;
    markersRef.current.forEach(marker=>marker.destroy());markersRef.current=[];
    const add=(coordinates:Coordinates,label:"A"|"B")=>markersRef.current.push(new mapgl.HtmlMarker(map,{coordinates,anchor:[18,44],html:`<div class="two-gis-point two-gis-point-${label.toLowerCase()}"><span>${label}</span></div>`}));
    if(selection.origin)add(selection.origin,"A");if(selection.destination)add(selection.destination,"B");
    const focus=selection.destination??selection.origin;if(focus)map.setCenter(focus,{duration:350});
  },[selection]);

  useEffect(() => {
    const map=mapRef.current,mapgl=mapglRef.current;if(!map||!mapgl)return;
    linesRef.current.forEach(line=>line.destroy());linesRef.current=[];
    const fastest=candidates.reduce<CandidateRoute|undefined>((best,item)=>!best||item.durationSeconds<best.durationSeconds?item:best,undefined);
    const safest=candidates.reduce<CandidateRoute|undefined>((best,item)=>!best||(item.safetyScore??0)>(best.safetyScore??0)?item:best,undefined);
    const ordered=[...candidates].sort((a,b)=>(a.id===selectedRouteId?1:0)-(b.id===selectedRouteId?1:0));
    for(const route of ordered){
      const selected=route.id===selectedRouteId;
      const baseColor=route.id===safest?.id?"#18a77b":route.id===fastest?.id?"#f08b3e":"#3978f6";
      const line=new mapgl.Polyline(map,{coordinates:route.geometry,color:selected?baseColor:`${baseColor}78`,width:selected?9:4,color2:selected?"#ffffff":"#ffffff88",width2:selected?13:7,zIndex:selected?5:2,interactive:true});
      line.on("click",()=>onSelectedRouteChange(route.id));linesRef.current.push(line);
    }
  },[candidates,selectedRouteId]);

  useEffect(()=>{
    const map=mapRef.current,mapgl=mapglRef.current;if(!map||!mapgl)return;
    safetyMarkersRef.current.forEach(marker=>marker.destroy());safetyMarkersRef.current=[];
    if(showCrime)for(const event of crimeEvents.slice(0,800)){
      const colors=["#94a3a8","#e5aa45","#e67b3f","#db5549","#a72f42"];
      const marker=new mapgl.CircleMarker(map,{coordinates:event.coordinates,diameter:5+event.severity*1.4,color:colors[event.severity],strokeColor:"#ffffffcc",strokeWidth:1,minZoom:12,zIndex:3});
      marker.on("click",()=>onSafetyEventClick({kind:"crime",event}));safetyMarkersRef.current.push(marker);
    }
    if(showAccidents)for(const event of accidentEvents.slice(0,800)){
      const marker=new mapgl.CircleMarker(map,{coordinates:event.coordinates,diameter:7,color:"#3978f6",strokeColor:"#ffffff",strokeWidth:1,minZoom:12,zIndex:3});
      marker.on("click",()=>onSafetyEventClick({kind:"accident",event}));safetyMarkersRef.current.push(marker);
    }
  },[crimeEvents,accidentEvents,showCrime,showAccidents,onSafetyEventClick]);

  useEffect(()=>{
    const map=mapRef.current,mapgl=mapglRef.current;if(!map||!mapgl)return;
    neighborhoodCircleRef.current?.destroy();neighborhoodMarkerRef.current?.destroy();neighborhoodCircleRef.current=null;neighborhoodMarkerRef.current=null;
    if(neighborhoodCenter){neighborhoodCircleRef.current=new mapgl.Circle(map,{coordinates:neighborhoodCenter,radius:1000,color:"#18a77b18",strokeColor:"#16866b99",strokeWidth:2,interactive:false,zIndex:1});neighborhoodMarkerRef.current=new mapgl.CircleMarker(map,{coordinates:neighborhoodCenter,diameter:12,color:"#0d7b5e",strokeColor:"#ffffff",strokeWidth:3,zIndex:6});map.setCenter(neighborhoodCenter,{duration:300});}
  },[neighborhoodCenter]);

  return <div ref={containerRef} className="two-gis-map" aria-label="Интерактивная карта 2GIS города Шымкент"/>;
}
