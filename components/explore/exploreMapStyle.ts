import type { LayerSpecification, RasterSourceSpecification, StyleSpecification } from "maplibre-gl";

export const WORLD_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
export const SATELLITE_ZOOM = 14;
export const STREET_ZOOM = 19;
export const mapChoices = ["world", "norway", "satellite"] as const;
export type MapChoice = (typeof mapChoices)[number];

const rasterMaps: Record<Exclude<MapChoice, "world">, RasterSourceSpecification> = {
  norway: {
    type: "raster",
    tiles: ["https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png"],
    tileSize: 256,
    maxzoom: STREET_ZOOM,
    attribution: '<a href="https://www.kartverket.no/" rel="noopener noreferrer">© Kartverket</a>',
  },
  satellite: {
    type: "raster",
    tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"],
    tileSize: 256,
    maxzoom: SATELLITE_ZOOM,
    attribution: '<a href="https://cloudless.eox.at/" rel="noopener noreferrer">EOxCloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)</a>',
  },
};

const guideLayers: LayerSpecification[] = [
  { id: "arrival-fill", type: "fill", source: "arrival-areas", paint: {
    "fill-color": ["case", ["get", "highlighted"], "#147a55", "#245a74"], "fill-opacity": 0.24,
  } },
  { id: "arrival-border", type: "line", source: "arrival-areas", paint: {
    "line-color": ["case", ["get", "highlighted"], "#147a55", "#245a74"], "line-width": 2,
  } },
  { id: "draft-line", type: "line", source: "polygon-draft", filter: ["==", "edge", "drawn"],
    paint: { "line-color": "#197950", "line-width": 3 } },
  { id: "draft-close", type: "line", source: "polygon-draft", filter: ["==", "edge", "closing"],
    paint: { "line-color": "#197950", "line-width": 3, "line-dasharray": [2, 2] } },
  { id: "draft-corners", type: "circle", source: "polygon-draft", filter: ["==", "$type", "Point"],
    paint: { "circle-color": "#197950", "circle-radius": 5, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } },
];

export function exploreMapStyle(choice: MapChoice, world?: StyleSpecification): StyleSpecification {
  const raster = choice !== "world";
  const basemapLayers: LayerSpecification[] = raster
    ? [{ id: "explore-basemap", type: "raster", source: "explore-basemap" }]
    : world?.layers ?? [];
  return {
    version: 8,
    ...(choice === "world" && world ? { glyphs: world.glyphs, sprite: world.sprite } : {}),
    sources: {
      ...(raster ? { "explore-basemap": rasterMaps[choice] } : world?.sources ?? {}),
      "arrival-areas": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "polygon-draft": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [...basemapLayers, ...guideLayers],
  };
}
