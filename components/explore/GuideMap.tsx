"use client";

import { useEffect, useRef, useState } from "react";
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { checkedPoint, type GuideStop, type Point } from "@/lib/explore/guide";

type Props = {
  stops: GuideStop[];
  onPick?: (point: Point) => void;
  onStop?: (id: string) => void;
  stopLabel?: (stop: GuideStop, number: number) => string;
  idle: string;
  unavailable: string;
  label: string;
  position?: Point | null;
};

export default function GuideMap({ stops, onPick, onStop, stopLabel, idle, unavailable, label, position }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const fitted = useRef(false);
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
        style: {
          version: 8,
          sources: {
            kartverket: {
              type: "raster",
              tiles: ["https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution: '<a href="https://www.kartverket.no/" rel="noopener noreferrer">© Kartverket</a>',
            },
          },
          layers: [{ id: "topo", type: "raster", source: "kartverket" }],
        },
      });
    } catch {
      const deferred = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(deferred);
    }
    instance.addControl(new NavigationControl({ showCompass: false }));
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
      map.current = null;
      instance.remove();
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const bounds = new LngLatBounds();
    const markers = stops.flatMap((stop, index) => {
      const { point } = stop;
      if (!point) return [];
      const coordinates: [number, number] = [point.lng, point.lat];
      bounds.extend(coordinates);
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
    if (!position || !map.current) return;
    const element = document.createElement("span");
    element.className = "explore-current-pin";
    const marker = new Marker({ element }).setLngLat([position.lng, position.lat]).addTo(map.current);
    return () => { marker.remove(); };
  }, [position]);

  return (
    <div className="explore-map-frame">
      <div ref={container} className="explore-map" role="region" aria-label={label} />
      <p className="explore-map-message" role="status">{failed ? unavailable : idle}</p>
    </div>
  );
}
