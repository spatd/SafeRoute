import type { Coordinates, PlaceSuggestion } from "../../types/routing";

const SHYMKENT_CENTER: Coordinates = [69.5869, 42.3155];

type SuggestItem = {
  id?: string;
  name?: string;
  full_name?: string;
  address_name?: string;
  full_address_name?: string;
  point?: { lon?: number; lat?: number };
  geometry?: { centroid?: string };
};

function coordinatesOf(item: SuggestItem): Coordinates | null {
  if (Number.isFinite(item.point?.lon) && Number.isFinite(item.point?.lat)) {
    return [item.point!.lon!, item.point!.lat!];
  }
  const match = item.geometry?.centroid?.match(/POINT\s*\(([-\d.]+)\s+([-\d.]+)\)/i);
  if (!match) return null;
  const coordinates: Coordinates = [Number(match[1]), Number(match[2])];
  return coordinates.every(Number.isFinite) ? coordinates : null;
}

export async function searchPlaces(query: string, apiKey: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const params = new URLSearchParams({
    q: query.trim(),
    key: apiKey,
    locale: "ru_KZ",
    location: SHYMKENT_CENTER.join(","),
    suggest_type: "route_endpoint",
    page_size: "7",
    fields: "items.point,items.geometry.centroid,items.address_name,items.full_address_name",
  });
  const response = await fetch(`https://catalog.api.2gis.com/3.0/suggests?${params}`, { signal });
  if (!response.ok) throw new Error(`2GIS Suggest API returned ${response.status}`);
  const payload = await response.json() as { meta?: { code?: number }; result?: { items?: SuggestItem[] } };
  if (payload.meta?.code && payload.meta.code !== 200) throw new Error(`2GIS Suggest API code ${payload.meta.code}`);
  return (payload.result?.items ?? []).flatMap((item, index) => {
    const coordinates = coordinatesOf(item);
    const name = item.name ?? item.full_name;
    if (!coordinates || !name) return [];
    return [{
      id: item.id ?? `${coordinates.join(":")}:${index}`,
      name,
      address: item.address_name ?? item.full_address_name,
      coordinates,
    }];
  });
}

type AdmDiv={name?:string;type?:string};
export async function reverseGeocode(coordinates:Coordinates,apiKey:string,signal?:AbortSignal){
  const params=new URLSearchParams({lon:String(coordinates[0]),lat:String(coordinates[1]),key:apiKey,locale:"ru_KZ",radius:"100",page_size:"3",fields:"items.adm_div,items.address"});
  const response=await fetch(`https://catalog.api.2gis.com/3.0/items/geocode?${params}`,{signal});
  if(!response.ok)throw new Error(`2GIS Geocoder returned ${response.status}`);
  const payload=await response.json() as {result?:{items?:Array<{name?:string;full_name?:string;address_name?:string;adm_div?:AdmDiv[]}>}};
  const items=payload.result?.items??[],divisions=items.flatMap(item=>item.adm_div??[]);
  const local=divisions.find(item=>item.type?.includes("district")||item.type?.includes("place"))??divisions.at(-1);
  return items[0]?.name??local?.name??items[0]?.address_name??items[0]?.full_name??"Выбранный район";
}
