"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Circle, Pentagon } from "lucide-react";
import { FullscreenControl, LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { checkedPoint, MAX_STOP_RADIUS, MIN_STOP_RADIUS, type GuideStop, type GuideWaypoint, type Point } from "@/lib/explore/guide";
import { arrivalRing, distanceMeters, radiusRing } from "@/lib/explore/arrival";
import { polygonRing } from "@/lib/explore/arrivalPolygon";
import { routeSegments } from "@/lib/explore/routeMap";
import type { ExploreCopy } from "./copy";
import { exploreMapStyle, WORLD_STYLE_URL } from "./exploreMapStyle";
import { waypointIcons } from "./waypointCopy";
import "./waypointMap.css";
import "./walkPins.css";

type MapStatus = "loading" | "ready" | "unavailable" | "unsupported";

// Keep the handle reachable even when a 5 m circle fits underneath the pin.
// The offset is in screen pixels only; the marker coordinates stay on the ring.
function alignRadiusHandle(map: MapLibreMap, marker: Marker, center: Point) {
  const origin = map.project([center.lng, center.lat]);
  const delta = map.project(marker.getLngLat()).sub(origin);
  const gap = Math.max(0, 36 - delta.mag());
  const angle = Math.atan2(delta.y, delta.x);
  marker.setOffset([gap * Math.cos(angle), gap * Math.sin(angle)]);
  marker.getElement().style.setProperty("--handle-gap", gap + "px");
  marker.getElement().style.setProperty("--handle-direction", (angle + Math.PI) + "rad");
}

type Props = {
  stops: GuideStop[];
  onPick?: (point: Point) => void;
  onStop?: (id: string) => void;
  onMoveStop?: (id: string, point: Point) => void;
  waypoints?: GuideWaypoint[];
  highlightedWaypoint?: string;
  onWaypoint?: (id: string) => void;
  onMoveWaypoint?: (id: string, point: Point) => void;
  waypointLabel?: (item: GuideWaypoint) => string;
  showRouteLine?: boolean;
  walkingRoute?: string[];
  fitRequest?: number;
  stopLabel?: (stop: GuideStop, number: number) => string;
  idle?: string;
  unavailable: string;
  label: string;
  position?: Point | null;
  simulatedPositionLabel?: string;
  highlighted?: string;
  visited?: ReadonlySet<string>;
  visitedLabel?: string;
  following?: boolean;
  onManualMove?: () => void;
  showAllRequest?: number;
  centerRequest?: number;
  searchCenter?: { point: Point; zoom: number } | null;
  polygonDraft?: Point[] | null;
  polygonFinish?: { point: Point; onClose: () => void };
  radiusEditor?: { point: Point; meters: number; label: string; hint: string; onChange: (meters: number) => void };
  drawControls?: { shape: "circle" | "polygon"; onCircle: () => void; onPolygon: () => void };
  fullscreenPanel?: RefObject<HTMLDivElement | null>;
  onFullscreen?: (active: boolean) => void;
  mapCopy: Pick<ExploreCopy, "expandMap" | "exitMap" | "yourLocation" | "firstPolygonCorner"
    | "loadingWorldMap" | "retryMap" | "drawCircle" | "drawPolygon" | "zoneTools">;
};

// Keep one marker per id. Updating a note, moving by keyboard or playing back the
// route must not recreate the button and lose its focus or an ongoing drag.
function WaypointPin({ map, item, selected, label, select, move }: {
  map: RefObject<MapLibreMap | null>;
  item: GuideWaypoint;
  selected: boolean;
  label: string;
  select: Props["onWaypoint"];
  move: Props["onMoveWaypoint"];
}) {
  const [marker] = useState(() => new Marker({
    element: document.createElement("div"), className: "explore-waypoint-anchor",
  }));
  const draggable = Boolean(select && move);
  const Icon = waypointIcons[item.kind];
  const saveMove = useEffectEvent(() => {
    const { lat, lng } = marker.getLngLat().wrap();
    const point = checkedPoint(lat, lng);
    if (point && move) move(item.id, point);
    else marker.setLngLat([item.point.lng, item.point.lat]);
  });
  useEffect(() => {
    marker.setLngLat([item.point.lng, item.point.lat]);
  }, [marker, item.point.lng, item.point.lat]);
  useEffect(() => {
    if (!map.current) return;
    marker.addTo(map.current);
    const finish = () => saveMove();
    marker.on("dragend", finish);
    return () => {
      marker.off("dragend", finish);
      marker.remove();
    };
  }, [marker, map]);
  useEffect(() => {
    marker.setDraggable(draggable);
  }, [marker, draggable]);

  const icon = <Icon size={18} strokeWidth={2.4} aria-hidden />;
  return createPortal(select
    ? <button className="explore-waypoint-pin" data-kind={item.kind} type="button" title={label}
        aria-label={label} aria-pressed={selected} onClick={event => {
          event.stopPropagation();
          if (!event.defaultPrevented) select(item.id);
        }} onKeyDown={event => {
          if (!map.current || !move) return;
          const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
          const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
          if (!dx && !dy) return;
          event.preventDefault();
          event.stopPropagation();
          const { x, y } = map.current.project(marker.getLngLat());
          const step = event.shiftKey ? 10 : 1;
          const { lat, lng } = map.current.unproject([x + dx * step, y + dy * step]).wrap();
          const point = checkedPoint(lat, lng);
          if (point) move(item.id, point);
        }}>{icon}</button>
    : <span className="explore-waypoint-pin" data-kind={item.kind} role="img" aria-label={label}>{icon}</span>,
  marker.getElement());
}

export default function GuideMap({
  stops, onPick, onStop, onMoveStop, showRouteLine, walkingRoute, fitRequest = 0, stopLabel, idle, unavailable, label, position, highlighted,
  visited, visitedLabel, following, onManualMove, showAllRequest,
  waypoints, highlightedWaypoint, onWaypoint, onMoveWaypoint, waypointLabel,
  fullscreenPanel, onFullscreen, mapCopy, centerRequest = 0, searchCenter, polygonDraft, polygonFinish, radiusEditor, drawControls, simulatedPositionLabel,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const segments = useMemo(() => showRouteLine ? routeSegments(stops, walkingRoute) : [], [showRouteLine, stops, walkingRoute]);
  const map = useRef<MapLibreMap | null>(null);
  const fitted = useRef(false);
  const lastFitRequest = useRef(0);
  const fit = showAllRequest ?? fitRequest;
  const walking = visited !== undefined;
  const stopPins = useRef<Array<{ id: string; element: HTMLElement; name?: string }>>([]);
  const locationMarker = useRef<Marker | null>(null);
  const lastCenterRequest = useRef(0);
  const wasFollowing = useRef(false);
  const pick = useRef(onPick);
  const [status, setStatus] = useState<MapStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [drawContainer, setDrawContainer] = useState<HTMLDivElement | null>(null);
  const showDrawControls = Boolean(drawControls);
  const finishPolygon = useRef(polygonFinish?.onClose);
  useEffect(() => { finishPolygon.current = polygonFinish?.onClose; }, [polygonFinish]);
  const radiusMarker = useRef<Marker | null>(null);
  const draggingRadius = useRef(false);
  const radiusState = useRef(radiusEditor);
  useEffect(() => { radiusState.current = radiusEditor; }, [radiusEditor]);

  useEffect(() => { pick.current = onPick; }, [onPick]);

  const manualMove = useEffectEvent(() => { if (following) onManualMove?.(); });
  // The walk sheet takes up space in the flex layout, so the actual map
  // container is the visible viewport, even after a sheet resize.
  const keepFixInView = useEffectEvent(() => {
    const instance = map.current;
    if (!instance || !position || !locationMarker.current || !(following ?? simulatedPositionLabel) || instance.isMoving()) return;
    const center: [number, number] = [position.lng, position.lat];
    const { x, y } = instance.project(center);
    const { clientWidth: w, clientHeight: h } = instance.getContainer();
    // Leave room for ordinary GPS jitter without constantly moving the map.
    const inset = simulatedPositionLabel ? .12 : .3;
    if (x < inset * w || x > (1 - inset) * w || y < inset * h || y > (1 - inset) * h) {
      instance.easeTo({ center, duration: 260 });
    }
  });

  // Waypoint portals attach to the map in their mount effects.
  useLayoutEffect(() => {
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
        style: exploreMapStyle(),
      });
    } catch {
      const deferred = window.setTimeout(() => setStatus("unsupported"), 0);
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
    if (showDrawControls) {
      const controls = document.createElement("div");
      controls.className = "maplibregl-ctrl maplibregl-ctrl-group explore-draw-controls";
      instance.addControl({
        onAdd() {
          setDrawContainer(controls);
          return controls;
        },
        onRemove() { controls.remove(); },
      }, "top-right");
    }
    map.current = instance;
    fitted.current = false;
    instance.on("movestart", event => {
      // Camera calls and resizes have no input event. Panning, pinch zoom
      // and the navigation buttons do, and should pause following.
      if (event.originalEvent) manualMove();
    });
    instance.on("resize", () => keepFixInView());
    instance.on("error", () => setStatus("unavailable"));
    instance.on("sourcedata", event => {
      if (event.tile && event.sourceDataType === "content"
        && event.sourceId !== "arrival-areas" && event.sourceId !== "polygon-draft" && event.sourceId !== "route-line") setStatus("ready");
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
  }, [fullscreenPanel, mapCopy.expandMap, mapCopy.exitMap, onFullscreen, showDrawControls]);

  // Keep marker elements and their keyboard focus when a visit is recorded.
  const updateWalkPins = useEffectEvent(() => {
    if (!visited) return;
    for (const { id, element, name } of stopPins.current) {
      const seen = visited.has(id);
      element.dataset.visited = String(seen);
      element.setAttribute("aria-current", String(id === highlighted));
      if (name) element.setAttribute("aria-label", seen && visitedLabel ? name + " · " + visitedLabel : name);
    }
  });
  useEffect(() => { updateWalkPins(); }, [visited, visitedLabel, highlighted]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const markers = stops.flatMap((stop, index) => {
      const { point } = stop;
      if (!point) return [];
      const coordinates: [number, number] = [point.lng, point.lat];
      const element = document.createElement(onStop ? "button" : "span");
      element.className = onMoveStop ? "explore-pin explore-draggable-pin" : "explore-pin";
      element.textContent = String(index + 1);
      const name = onStop && stopLabel?.(stop, index + 1);
      if (element instanceof HTMLButtonElement && onStop && name) {
        element.type = "button";
        element.setAttribute("aria-label", name);
        element.addEventListener("click", event => {
          event.stopPropagation();
          if (!event.defaultPrevented) onStop(stop.id);
        });
      }
      // Lift the number clear of the blue dot when both coordinates coincide.
      const marker = new Marker({
        element, draggable: Boolean(onMoveStop), anchor: walking ? "bottom" : "center", offset: walking ? [0, -10] : [0, 0],
      }).setLngLat(coordinates).addTo(instance);
      if (onMoveStop) marker.on("dragend", () => {
        const { lat, lng } = marker.getLngLat().wrap();
        const next = checkedPoint(lat, lng);
        if (next) onMoveStop(stop.id, next);
        else marker.setLngLat(coordinates);
      });
      return [{ marker, id: stop.id, element, name }];
    });
    stopPins.current = markers;
    updateWalkPins();
    return () => {
      stopPins.current = [];
      markers.forEach(({ marker }) => marker.remove());
    };
  }, [stops, onStop, onMoveStop, stopLabel, walking]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || (fitted.current && lastFitRequest.current === fit)) return;
    const bounds = new LngLatBounds();
    for (const stop of stops) {
      if (!stop.point) continue;
      bounds.extend([stop.point.lng, stop.point.lat]);
      for (const [lng, lat] of arrivalRing(stop)) bounds.extend([lng, lat]);
    }
    for (const item of waypoints ?? []) bounds.extend([item.point.lng, item.point.lat]);
    if (bounds.isEmpty()) return;
    if (walkingRoute) for (const segment of segments) for (const coordinate of segment) bounds.extend(coordinate);
    if (walking) instance.resize();
    const { clientHeight: height, clientWidth: width } = instance.getContainer();
    // Keep the pins above the walk controls, even on a small screen.
    const padding = walking
      ? {
          left: height < 190 ? Math.min(136, width * .4) : 46, right: 76,
          top: Math.min(56, height * .4), bottom: Math.min(92, height * .4),
        }
      : { left: 42, right: 62, top: 42, bottom: 42 };
    instance.fitBounds(bounds, { padding, maxZoom: 15, duration: 0 });
    fitted.current = true;
    lastFitRequest.current = fit;
  }, [stops, fit, segments, walkingRoute, waypoints, walking]);

  const editingWaypoint = radiusEditor && highlightedWaypoint ? waypoints?.find(item => item.id === highlightedWaypoint) : undefined;
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const drawAreas = () => {
      const features = stops.flatMap(stop => stop.point && !(polygonDraft && stop.id === highlighted) ? [{
        type: "Feature" as const,
        geometry: { type: "Polygon" as const, coordinates: [arrivalRing(stop)] },
        properties: { highlighted: stop.id === highlighted, waypoint: false },
      }] : []);
      if (editingWaypoint) features.push({
        type: "Feature",
        geometry: { type: "Polygon", coordinates: [radiusRing(editingWaypoint.point, editingWaypoint.radiusMeters)] },
        properties: { highlighted: true, waypoint: true },
      });
      instance.getSource<GeoJSONSource>("arrival-areas")?.setData({ type: "FeatureCollection", features });
      instance.getSource<GeoJSONSource>("route-line")?.setData({
        type: "FeatureCollection",
        features: segments.map(coordinates => ({
          type: "Feature", geometry: { type: "LineString", coordinates }, properties: {},
        })),
      });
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
  }, [stops, highlighted, polygonDraft, segments, editingWaypoint]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const controller = new AbortController();
    let cancelled = false;
    const timeout = window.setTimeout(() => controller.abort(), 8000);

    async function loadWorldStyle(target: MapLibreMap) {
      try {
        const response = await fetch(WORLD_STYLE_URL, {
          signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer",
        });
        if (!response.ok) throw new Error("World map unavailable");
        const style: StyleSpecification = await response.json();
        if (style.version !== 8 || !style.sources || !Array.isArray(style.layers)) throw new Error("World map style unavailable");
        if (cancelled) return;
        target.setStyle(exploreMapStyle(style), { diff: false });
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("unavailable");
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void loadWorldStyle(instance);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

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
  const waypointHandle = Boolean(editingWaypoint);
  useEffect(() => {
    const instance = map.current;
    const editor = radiusState.current;
    if (!instance || !radiusPoint || !radiusLabel || !editor) return;
    const element = document.createElement("span");
    element.className = waypointHandle ? "explore-radius-handle explore-waypoint-handle" : "explore-radius-handle";
    element.tabIndex = 0;
    element.setAttribute("role", "slider");
    element.setAttribute("aria-label", radiusLabel);
    element.setAttribute("aria-valuemin", String(MIN_STOP_RADIUS));
    element.setAttribute("aria-valuemax", String(MAX_STOP_RADIUS));
    element.addEventListener("click", event => event.stopPropagation());
    element.addEventListener("keydown", event => {
      const current = radiusState.current;
      if (!current) return;
      let meters: number;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowUp": meters = current.meters + (event.shiftKey ? 5 : 1); break;
        case "ArrowLeft":
        case "ArrowDown": meters = current.meters - (event.shiftKey ? 5 : 1); break;
        case "Home": meters = MIN_STOP_RADIUS; break;
        case "End": meters = MAX_STOP_RADIUS; break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      const radius = Math.max(MIN_STOP_RADIUS, Math.min(MAX_STOP_RADIUS, meters));
      if (radius !== current.meters) current.onChange(radius);
    });
    const [lng, lat] = radiusRing(radiusPoint, editor.meters)[12];
    const marker = new Marker({ element, draggable: true }).setLngLat([lng, lat]).addTo(instance);
    radiusMarker.current = marker;
    const align = () => {
      if (!draggingRadius.current) alignRadiusHandle(instance, marker, radiusPoint);
    };
    instance.on("move", align);
    const updateRadius = () => {
      let edge = marker.getLngLat().wrap();
      // Dragging towards or across the pin must reach the minimum even
      // when the handle has a visual offset.
      const offset = marker.getOffset();
      if (offset.mag()) {
        const origin = instance.project([radiusPoint.lng, radiusPoint.lat]);
        const delta = instance.project(marker.getLngLat()).add(offset).sub(origin);
        const scale = Math.max(0, 1 - offset.mag() / delta.mag());
        edge = instance.unproject(origin.add(delta.mult(scale))).wrap();
      }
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
      align();
    });
    return () => {
      instance.off("move", align);
      draggingRadius.current = false;
      radiusMarker.current = null;
      marker.remove();
    };
  }, [radiusPoint, radiusLabel, waypointHandle]);

  const radiusMeters = radiusEditor?.meters;
  const radiusHint = radiusEditor?.hint;
  useEffect(() => {
    const marker = radiusMarker.current;
    if (!map.current || !marker || !radiusPoint || radiusMeters === undefined) return;
    const handle = marker.getElement();
    const value = radiusMeters + " m";
    handle.setAttribute("aria-valuenow", String(radiusMeters));
    handle.setAttribute("aria-valuetext", value);
    handle.title = radiusHint ? radiusHint + " (" + value + ")" : value;
    if (!draggingRadius.current) {
      const [lng, lat] = radiusRing(radiusPoint, radiusMeters)[12];
      marker.setLngLat([lng, lat]);
      alignRadiusHandle(map.current, marker, radiusPoint);
    }
  }, [radiusPoint, radiusMeters, radiusHint, radiusLabel, waypointHandle]);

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
      element.setAttribute("aria-label", simulatedPositionLabel ?? mapCopy.yourLocation);
      locationMarker.current = new Marker({ element }).setLngLat(coordinates).addTo(instance);
    }
    const resume = following && !wasFollowing.current;
    wasFollowing.current = !!following;
    if (following === false) return;
    if (firstFix || resume || lastCenterRequest.current !== centerRequest) {
      lastCenterRequest.current = centerRequest;
      instance.jumpTo({ center: coordinates, zoom: Math.min(instance.getMaxZoom(), Math.max(instance.getZoom(), 15)) });
    } else keepFixInView();
  }, [position, centerRequest, mapCopy.yourLocation, simulatedPositionLabel, following]);

  const mapUnavailable = status === "unavailable" || status === "unsupported";
  const message = mapUnavailable ? unavailable : status === "loading" ? mapCopy.loadingWorldMap : idle;

  return (
    <div className="explore-map-frame">
      <div ref={container} className="explore-map" role="region" aria-label={label} />
      {waypoints?.map(item => <WaypointPin key={item.id} map={map} item={item} selected={item.id === highlightedWaypoint}
        label={waypointLabel?.(item) ?? (item.note || item.kind)} select={onWaypoint} move={onMoveWaypoint} />)}
      {drawControls && drawContainer && createPortal(<div role="group" aria-label={mapCopy.zoneTools}>
        <button type="button" aria-label={mapCopy.drawCircle} title={mapCopy.drawCircle}
          aria-pressed={drawControls.shape === "circle"} onClick={drawControls.onCircle}>
          <Circle size={17} aria-hidden="true" />
        </button>
        <button type="button" aria-label={mapCopy.drawPolygon} title={mapCopy.drawPolygon}
          aria-pressed={drawControls.shape === "polygon"} onClick={drawControls.onPolygon}>
          <Pentagon size={17} aria-hidden="true" />
        </button>
      </div>, drawContainer)}
      {message && <div className="explore-map-message">
        <span role="status">{message}</span>
        {status === "unavailable" && <button className="explore-map-retry" type="button" onClick={() => {
          setStatus("loading");
          setAttempt(current => current + 1);
        }}>{mapCopy.retryMap}</button>}
      </div>}
    </div>
  );
}
