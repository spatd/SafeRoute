export const ARCGIS_LAYERS = {
  crime: {
    url: "https://gis.kgp.kz/arcgis/rest/services/KPSSU/crime/FeatureServer/1/query",
    outFields: "objectid,yr,period,crime_code,time_period,hard_code,dat_sover,stat,reg_code,city_code,fz1r18p5,fz1r18p6,weekday",
    pageSize: 5000,
  },
  accidents: {
    url: "https://gis.kgp.kz/arcgis/rest/services/KPSSU/DTP/FeatureServer/0/query",
    outFields: "objectid,fd1r08p1,rta_date,yr,period,fd1r06p1,fd1r06p2,fd1r06p3",
    pageSize: 2000,
  },
} as const;

export const SHYMKENT_BBOX = { west: 69.35, south: 42.15, east: 69.85, north: 42.55 } as const;
export const ROUTE_QUERY_PADDING_METERS = 300;
