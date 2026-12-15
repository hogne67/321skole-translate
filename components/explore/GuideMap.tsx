"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { FullscreenControl, LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { checkedPoint, MAX_STOP_RADIUS, MIN_STOP_RADIUS, type GuideStop, type Point } from "@/lib/explore/guide";
import { arrivalRing, distanceMeters, radiusRing } from "@/lib/explore/arrival";
import { polygonRing } from "@/lib/explore/arrivalPolygon";
import type { ExploreCopy } from "./copy";

const SATELLITE_ZOOM = 14;

type Props = {
  stops: GuideStop[];
  onPick?: (point: Point) => void;
  onStop?: (id: string) => void;
  stopLabel?: (stop: GuideStop, number: number) => string;
  idle?: string;
  unavailable: string;
  label: string;
  position?: Point | null;
  highlighted?: string;
  centerRequest?: number;
  searchCenter?: { point: Point; zoom: number } | null;
  satellite?: boolean;
  polygonDraft?: Point[] | null;
  polygonFinish?: { point: Point; onClose: () => void };
  radiusEditor?: { point: Point; meters: number; label: string; onChange: (meters: number) => void };
  fullscreenPanel?: RefObject<HTMLDivElement | null>;
  onFullscreen?: (active: boolean) => void;
  mapCopy: Pick<ExploreCopy, "expandMap" | "exitMap" | "yourLocation" | "firstPolygonCorner" | "satelliteDetail" | "satelliteOverview">;
};

export default function GuideMap({
  stops, onPick, onStop, stopLabel, idle, unavailable, label, position, highlighted,
  fullscreenPanel, onFullscreen, mapCopy, centerRequest = 0, searchCenter, satellite = false, polygonDraft, polygonFinish, radiusEditor,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const fitted = useRef(false);
  const locationMarker = useRef<Marker | null>(null);
  const lastCenterRequest = useRef(0);
  const pick = useRef(onPick);
  const [failed, setFailed] = useState(false);
  const [beyondSatelliteZoom, setBeyondSatelliteZoom] = useState(false);
  const finishPolygon = useRef(polygonFinish?.onClose);
  useEffect(() => { finishPolygon.current = polygonFinish?.onClose; }, [polygonFinish]);
  const radiusMarker = useRef<Marker | null>(null);
  const draggingRadius = useRef(false);
  const radiusState = useRef(radiusEditor);
  useEffect(() => { radiusState.current = radiusEditor; }, [radiusEditor]);

  useEffect(() => { pick.current = onPick; }, [onPick]);

  useEffect(() => {
    if (!container.current) return;
    let instance: MapLibreMap;
    try {
      // Resolve the worker through the app bundler so it is served alongside the map.
      setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
      instance = new MapLibreMap({
        container: container.current,
        center: [10.75, 59.91],
        zoom: 5,
        maxZoom: 19,
        attributionControl: { compact: false },
        locale: { "FullscreenControl.Enter": mapCopy.expandMap, "FullscreenControl.Exit": mapCopy.exitMap },
        style: {
          version: 8,
          sources: {
            "arrival-areas": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
            "polygon-draft": { type: "geojson", data: { type: "FeatureCollection", features: [] } },
            satellite: {
              type: "raster",
              tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"],
              tileSize: 256,
              maxzoom: SATELLITE_ZOOM,
              attribution: '<a href="https://cloudless.eox.at/" rel="noopener noreferrer">EOxCloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)</a>',
            },
            kartverket: {
              type: "raster",
              tiles: ["https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution: '<a href="https://www.kartverket.no/" rel="noopener noreferrer">© Kartverket</a>',
            },
          },
          layers: [
            { id: "topo", type: "raster", source: "kartverket" },
            { id: "satellite", type: "raster", source: "satellite", layout: { visibility: "none" } },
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
          ],
        },
      });
    } catch {
      const deferred = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(deferred);
    }
    instance.addControl(new NavigationControl({ showCompass: false }));
    if (fullscreenPanel?.current) {
      const container = fullscreenPanel.current;
      const fullscreen = new FullscreenControl({
        container,
        pseudo: !document.fullscreenEnabled || typeof container.requestFullscreen !== "function",
      });
      fullscreen.on("fullscreenstart", () => onFullscreen?.(true));
      fullscreen.on("fullscreenend", () => onFullscreen?.(false));
      instance.addControl(fullscreen);
    }
    map.current = instance;
    fitted.current = false;
    instance.on("error", () => setFailed(true));
    instance.on("zoom", () => setBeyondSatelliteZoom(instance.getZoom() > SATELLITE_ZOOM + 0.01));
    instance.on("sourcedata", (event) => {
      if ((event.sourceId === "kartverket" || event.sourceId === "satellite") && event.sourceDataType === "content") setFailed(false);
    });
    instance.on("click", ({ lngLat, originalEvent }) => {
      if (originalEvent.defaultPrevented) return;
      const point = checkedPoint(lngLat.lat, lngLat.wrap().lng);
      if (point) pick.current?.(point);
    });
    return () => {
      locationMarker.current = null;
      map.current = null;
      instance.remove();
    };
  }, [fullscreenPanel, mapCopy.expandMap, mapCopy.exitMap, onFullscreen]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const bounds = new LngLatBounds();
    const markers = stops.flatMap((stop, index) => {
      const { point } = stop;
      if (!point) return [];
      const coordinates: [number, number] = [point.lng, point.lat];
      bounds.extend(coordinates);
      for (const [lng, lat] of arrivalRing(stop)) bounds.extend([lng, lat]);
      const element = document.createElement(onStop ? "button" : "span");
      element.className = "explore-pin";
      element.textContent = String(index + 1);
      if (element instanceof HTMLButtonElement && onStop && stopLabel) {
        element.type = "button";
        element.setAttribute("aria-label", stopLabel(stop, index + 1));
        element.addEventListener("click", event => {
          event.stopPropagation();
          onStop(stop.id);
        });
      }
      return [new Marker({ element }).setLngLat(coordinates).addTo(instance)];
    });
    if (!fitted.current && !bounds.isEmpty()) {
      instance.fitBounds(bounds, { padding: 42, maxZoom: 15, duration: 0 });
      fitted.current = true;
    }
    return () => { markers.forEach((marker) => marker.remove()); };
  }, [stops, onStop, stopLabel]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const drawAreas = () => {
      const features = stops.flatMap(stop => stop.point && !(polygonDraft && stop.id === highlighted) ? [{
        type: "Feature" as const,
        geometry: { type: "Polygon" as const, coordinates: [arrivalRing(stop)] },
        properties: { highlighted: stop.id === highlighted },
      }] : []);
      instance.getSource<GeoJSONSource>("arrival-areas")?.setData({ type: "FeatureCollection", features });
      const corners = polygonDraft?.length ? polygonRing(polygonDraft).slice(0, -1) : [];
      const draftFeatures = corners.map(coordinates => ({
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates },
        properties: {},
      }));
      const lines = corners.length > 1 ? [{
        type: "Feature" as const, geometry: { type: "LineString" as const, coordinates: corners }, properties: { edge: "drawn" },
      }] : [];
      if (corners.length >= 3) lines.push({
        type: "Feature", geometry: { type: "LineString", coordinates: [corners[corners.length - 1], corners[0]] },
        properties: { edge: "closing" },
      });
      instance.getSource<GeoJSONSource>("polygon-draft")?.setData({
        type: "FeatureCollection", features: [...draftFeatures, ...lines],
      });
    };
    drawAreas();
    instance.on("style.load", drawAreas);
    return () => { instance.off("style.load", drawAreas); };
  }, [stops, highlighted, polygonDraft]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const switchLayer = () => {
      instance.setLayoutProperty("satellite", "visibility", satellite && !beyondSatelliteZoom ? "visible" : "none");
    };
    if (instance.getLayer("topo")) switchLayer();
    instance.on("style.load", switchLayer);
    return () => { instance.off("style.load", switchLayer); };
  }, [satellite, beyondSatelliteZoom]);

  useEffect(() => {
    if (searchCenter) map.current?.jumpTo({
      center: [searchCenter.point.lng, searchCenter.point.lat], zoom: searchCenter.zoom,
    });
  }, [searchCenter]);

  const firstCorner = polygonFinish?.point;
  useEffect(() => {
    const instance = map.current;
    if (!instance || !firstCorner) return;
    const element = document.createElement("button");
    element.type = "button";
    element.className = "explore-zone-first";
    element.textContent = "1";
    element.title = mapCopy.firstPolygonCorner;
    element.setAttribute("aria-label", mapCopy.firstPolygonCorner);
    element.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      finishPolygon.current?.();
    });
    const marker = new Marker({ element }).setLngLat([firstCorner.lng, firstCorner.lat]).addTo(instance);
    return () => { marker.remove(); };
  }, [firstCorner, mapCopy.firstPolygonCorner]);

  const radiusLabel = radiusEditor?.label;
  const radiusPoint = radiusEditor?.point;
  useEffect(() => {
    const instance = map.current;
    const editor = radiusState.current;
    if (!instance || !radiusPoint || !radiusLabel || !editor) return;
    const element = document.createElement("span");
    element.className = "explore-radius-handle";
    element.title = radiusLabel;
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", radiusLabel);
    element.addEventListener("click", event => event.stopPropagation());
    const [lng, lat] = radiusRing(radiusPoint, editor.meters)[12];
    const marker = new Marker({ element, draggable: true }).setLngLat([lng, lat]).addTo(instance);
    radiusMarker.current = marker;
    const updateRadius = () => {
      const edge = marker.getLngLat().wrap();
      const meters = Math.round(distanceMeters(radiusPoint, { lat: edge.lat, lng: edge.lng }));
      const clamped = Math.max(MIN_STOP_RADIUS, Math.min(MAX_STOP_RADIUS, meters));
      if (radiusState.current?.meters !== clamped) radiusState.current?.onChange(clamped);
      return clamped;
    };
    marker.on("dragstart", () => { draggingRadius.current = true; });
    marker.on("drag", updateRadius);
    marker.on("dragend", () => {
      draggingRadius.current = false;
      const [nextLng, nextLat] = radiusRing(radiusPoint, updateRadius())[12];
      marker.setLngLat([nextLng, nextLat]);
    });
    return () => { draggingRadius.current = false; radiusMarker.current = null; marker.remove(); };
  }, [radiusPoint, radiusLabel]);

  const radiusMeters = radiusEditor?.meters;
  useEffect(() => {
    if (!radiusPoint || radiusMeters === undefined || draggingRadius.current) return;
    const [lng, lat] = radiusRing(radiusPoint, radiusMeters)[12];
    radiusMarker.current?.setLngLat([lng, lat]);
  }, [radiusPoint, radiusMeters]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (!position) {
      locationMarker.current?.remove();
      locationMarker.current = null;
      return;
    }
    const coordinates: [number, number] = [position.lng, position.lat];
    const firstFix = !locationMarker.current;
    if (locationMarker.current) locationMarker.current.setLngLat(coordinates);
    else {
      const element = document.createElement("span");
      element.className = "explore-current-pin";
      element.setAttribute("role", "img");
      element.setAttribute("aria-label", mapCopy.yourLocation);
      locationMarker.current = new Marker({ element }).setLngLat(coordinates).addTo(instance);
    }
    if (firstFix || lastCenterRequest.current !== centerRequest) {
      lastCenterRequest.current = centerRequest;
      instance.jumpTo({ center: coordinates, zoom: Math.max(instance.getZoom(), 15) });
    }
  }, [position, centerRequest, mapCopy.yourLocation]);

  return (
    <div className="explore-map-frame">
      <div ref={container} className="explore-map" role="region" aria-label={label} />
      {satellite && beyondSatelliteZoom ? <div className="explore-map-message">
        <span role="status">{mapCopy.satelliteDetail}</span>
        <button className="explore-map-overview" type="button" onClick={() => map.current?.jumpTo({ zoom: SATELLITE_ZOOM })}>
          {mapCopy.satelliteOverview}
        </button>
      </div> : (failed || idle) && <p className="explore-map-message" role="status">{failed ? unavailable : idle}</p>}
    </div>
  );
}
