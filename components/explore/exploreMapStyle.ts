import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

export const WORLD_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const guideLayers: LayerSpecification[] = [
  { id: "route-line-outline", type: "line", source: "route-line", paint: {
    "line-color": "#fff", "line-width": 5, "line-opacity": 0.9,
  } },
  { id: "route-line", type: "line", source: "route-line", paint: {
    "line-color": "#185648", "line-width": 3,
  } },
  { id: "arrival-fill", type: "fill", source: "arrival-areas", paint: {
    "fill-color": ["case", ["get", "waypoint"], "#ffaf20", ["get", "highlighted"], "#147a55", "#245a74"],
    "fill-opacity": 0.24,
  } },
  { id: "arrival-border", type: "line", source: "arrival-areas", paint: {
    "line-color": ["case", ["get", "waypoint"], "#a34f00", ["get", "highlighted"], "#147a55", "#245a74"],
    "line-width": 2,
  } },
  { id: "draft-line", type: "line", source: "polygon-draft", filter: ["==", "edge", "drawn"],
    paint: { "line-color": "#197950", "line-width": 3 } },
  { id: "draft-close", type: "line", source: "polygon-draft", filter: ["==", "edge", "closing"],
    paint: { "line-color": "#197950", "line-width": 3, "line-dasharray": [2, 2] } },
  { id: "draft-corners", type: "circle", source: "polygon-draft", filter: ["==", "$type", "Point"],
    paint: { "circle-color": "#197950", "circle-radius": 5, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } },
];

export function exploreMapStyle(world?: StyleSpecification): StyleSpecification {
  return {
    version: 8,
    ...(world?.glyphs !== undefined ? { glyphs: world.glyphs } : {}),
    ...(world?.sprite !== undefined ? { sprite: world.sprite } : {}),
    sources: {
      ...world?.sources,
      "route-line": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "arrival-areas": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      "polygon-draft": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [...(world?.layers ?? []), ...guideLayers],
  };
}
