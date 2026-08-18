import { ARCGIS_LAYERS, SHYMKENT_BBOX } from "../../../../lib/arcgis/config";
import { queryArcGisGeoJson, type BBox } from "../../../../lib/arcgis/client";
import { normalizeCrimeFeatures } from "../../../../lib/arcgis/crime";
import { normalizeAccidentFeatures } from "../../../../lib/arcgis/accidents";

export const runtime="edge";

function parseBbox(searchParams:URLSearchParams):BBox|null{
  const values=["west","south","east","north"].map(key=>Number(searchParams.get(key)));
  if(values.some(value=>!Number.isFinite(value)))return null;
  const [west,south,east,north]=values;
  if(west>=east||south>=north||west<SHYMKENT_BBOX.west||east>SHYMKENT_BBOX.east||south<SHYMKENT_BBOX.south||north>SHYMKENT_BBOX.north)return null;
  return {west,south,east,north};
}

export async function GET(request:Request,{params}:{params:Promise<{kind:string}>}){
  const {kind}=await params;
  if(kind!=="crime"&&kind!=="accidents")return Response.json({error:"Unknown safety layer"},{status:404});
  const bbox=parseBbox(new URL(request.url).searchParams);
  if(!bbox)return Response.json({error:"A valid Shymkent bounding box is required"},{status:400});
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45_000);
  try{
    const config=ARCGIS_LAYERS[kind];
    const features=await queryArcGisGeoJson(config.url,config.outFields,config.pageSize,bbox,controller.signal);
    const events=kind==="crime"?normalizeCrimeFeatures(features):normalizeAccidentFeatures(features);
    return Response.json({events,count:events.length},{headers:{"Cache-Control":"public, max-age=300, stale-while-revalidate=900"}});
  }catch(error){
    const message=error instanceof Error&&error.name==="AbortError"?"Government data request timed out":"Government data is temporarily unavailable";
    return Response.json({error:message},{status:503});
  }finally{clearTimeout(timeout);}
}
