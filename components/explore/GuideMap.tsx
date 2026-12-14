"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { FullscreenControl, LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { checkedPoint, type GuideStop, type Point } from "@/lib/explore/guide";
import { radiusRing, stopRadius } from "@/lib/explore/arrival";
import type { ExploreCopy } from "./copy";

type Props = {
  stops: GuideStop[];
  onPick?: (point: Point) => void;
  onStop?: (id: string) => void;
  stopLabel?: (stop: GuideStop, number: number) => string;
  idle: string;
  unavailable: string;
  label: string;
  position?: Point | null;
  highlighted?: string;
  centerRequest?: number;
  fullscreenPanel?: RefObject<HTMLDivElement | null>;
  onFullscreen?: (active: boolean) => void;
  mapCopy: Pick<ExploreCopy, "expandMap" | "exitMap" | "yourLocation">;
};

export default function GuideMap({
  stops, onPick, onStop, stopLabel, idle, unavailable, label, position, highlighted,
  fullscreenPanel, onFullscreen, mapCopy, centerRequest = 0,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const fitted = useRef(false);
  const locationMarker = useRef<Marker | null>(null);
  const lastCenterRequest = useRef(0);
  const pick = useRef(onPick);
  const [failed, setFailed] = useState(false);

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
            { id: "arrival-fill", type: "fill", source: "arrival-areas", paint: {
              "fill-color": ["case", ["get", "highlighted"], "#147a55", "#245a74"], "fill-opacity": 0.24,
            } },
            { id: "arrival-border", type: "line", source: "arrival-areas", paint: {
              "line-color": ["case", ["get", "highlighted"], "#147a55", "#245a74"], "line-width": 2,
            } },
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
    instance.on("sourcedata", (event) => {
      if (event.sourceId === "kartverket" && event.sourceDataType === "content") setFailed(false);
    });
    instance.on("click", ({ lngLat }) => {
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
      for (const [lng, lat] of radiusRing(point, stopRadius(stop))) bounds.extend([lng, lat]);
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
    const drawAreas = () => instance.getSource<GeoJSONSource>("arrival-areas")?.setData({
      type: "FeatureCollection",
      features: stops.flatMap(stop => stop.point ? [{
        type: "Feature",
        geometry: { type: "Polygon", coordinates: [radiusRing(stop.point, stopRadius(stop))] },
        properties: { highlighted: stop.id === highlighted },
      }] : []),
    });
    drawAreas();
    instance.on("style.load", drawAreas);
    return () => { instance.off("style.load", drawAreas); };
  }, [stops, highlighted]);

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
      <p className="explore-map-message" role="status">{failed ? unavailable : idle}</p>
    </div>
  );
}
