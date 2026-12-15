"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { FullscreenControl, LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { checkedPoint, MAX_STOP_RADIUS, MIN_STOP_RADIUS, type GuideStop, type Point } from "@/lib/explore/guide";
import { arrivalRing, distanceMeters, radiusRing } from "@/lib/explore/arrival";
import { polygonRing } from "@/lib/explore/arrivalPolygon";
import type { ExploreCopy } from "./copy";
import { exploreMapStyle, mapChoices, SATELLITE_ZOOM, STREET_ZOOM, WORLD_STYLE_URL, type MapChoice } from "./exploreMapStyle";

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
  polygonDraft?: Point[] | null;
  polygonFinish?: { point: Point; onClose: () => void };
  radiusEditor?: { point: Point; meters: number; label: string; onChange: (meters: number) => void };
  fullscreenPanel?: RefObject<HTMLDivElement | null>;
  onFullscreen?: (active: boolean) => void;
  mapCopy: Pick<ExploreCopy, "expandMap" | "exitMap" | "yourLocation" | "firstPolygonCorner"
    | "satellite" | "worldMap" | "norwayMap" | "mapLayers" | "loadingWorldMap" | "satelliteDetail" | "satelliteError" | "retryMap">;
};

export default function GuideMap({
  stops, onPick, onStop, stopLabel, idle, unavailable, label, position, highlighted,
  fullscreenPanel, onFullscreen, mapCopy, centerRequest = 0, searchCenter, polygonDraft, polygonFinish, radiusEditor,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const fitted = useRef(false);
  const locationMarker = useRef<Marker | null>(null);
  const lastCenterRequest = useRef(0);
  const pick = useRef(onPick);
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState<MapChoice>("world");
  const [worldStyle, setWorldStyle] = useState<StyleSpecification>();
  const [worldFailed, setWorldFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
        maxZoom: STREET_ZOOM,
        attributionControl: { compact: false },
        locale: { "FullscreenControl.Enter": mapCopy.expandMap, "FullscreenControl.Exit": mapCopy.exitMap },
        style: exploreMapStyle("world"),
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
    instance.on("sourcedata", event => {
      if (event.tile && event.sourceDataType === "content"
        && event.sourceId !== "arrival-areas" && event.sourceId !== "polygon-draft") setFailed(false);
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
    if (choice !== "world" || worldStyle) return;
    const controller = new AbortController();
    let cancelled = false;
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    async function loadWorldStyle() {
      try {
        const response = await fetch(WORLD_STYLE_URL, {
          signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer",
        });
        if (!response.ok) throw new Error("World map unavailable");
        const style: StyleSpecification = await response.json();
        if (style.version !== 8 || !style.sources || !Array.isArray(style.layers)) throw new Error("World map style unavailable");
        if (!cancelled) setWorldStyle(style);
      } catch {
        if (!cancelled) setWorldFailed(true);
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void loadWorldStyle();
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [choice, worldStyle, attempt]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const maximum = choice === "satellite" ? SATELLITE_ZOOM : STREET_ZOOM;
    if (instance.getZoom() > maximum) instance.jumpTo({ zoom: maximum });
    instance.setMaxZoom(maximum);
    instance.setStyle(exploreMapStyle(choice, worldStyle), { diff: false });
  }, [choice, worldStyle, attempt]);

  useEffect(() => {
    const instance = map.current;
    if (searchCenter && instance) instance.jumpTo({
      center: [searchCenter.point.lng, searchCenter.point.lat], zoom: Math.min(searchCenter.zoom, instance.getMaxZoom()),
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
      instance.jumpTo({ center: coordinates, zoom: Math.min(instance.getMaxZoom(), Math.max(instance.getZoom(), 15)) });
    }
  }, [position, centerRequest, mapCopy.yourLocation]);

  const mapUnavailable = failed || (choice === "world" && worldFailed);
  const labels = { world: mapCopy.worldMap, norway: mapCopy.norwayMap, satellite: mapCopy.satellite };
  let message = idle;
  if (mapUnavailable) message = choice === "satellite" ? mapCopy.satelliteError : unavailable;
  else if (choice === "world" && !worldStyle) message = mapCopy.loadingWorldMap;
  else if (choice === "satellite") message = mapCopy.satelliteDetail;

  function changeMap(next: MapChoice) {
    setFailed(false);
    setWorldFailed(false);
    if (next === choice) setAttempt(current => current + 1);
    else setChoice(next);
  }

  return (
    <div className="explore-map-frame">
      <div className="explore-map-layers explore-actions" role="group" aria-label={mapCopy.mapLayers}>
        {mapChoices.map(mode => <button type="button" key={mode} aria-pressed={choice === mode}
          onClick={() => { if (choice !== mode || mapUnavailable) changeMap(mode); }}>{labels[mode]}</button>)}
      </div>
      <div ref={container} className="explore-map" role="region" aria-label={label} />
      {message && <div className="explore-map-message">
        <span role="status">{message}</span>
        {mapUnavailable && <button className="explore-map-overview" type="button"
          onClick={() => changeMap(choice)}>{mapCopy.retryMap}</button>}
      </div>}
    </div>
  );
}
