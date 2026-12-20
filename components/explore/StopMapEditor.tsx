"use client";

import dynamic from "next/dynamic";
import { useLocale } from "next-intl";
import { waypointCopy, waypointLabel } from "./waypointCopy";
import { useRef, useState } from "react";
import { stopRadius } from "@/lib/explore/arrival";
import { circleView } from "@/lib/explore/routeMap";
import { MAX_ZONE_CORNERS, validArrivalPolygon } from "@/lib/explore/arrivalPolygon";
import type { GuideStop, GuideWaypoint, Point } from "@/lib/explore/guide";
import { RadiusControl } from "./RadiusControl";
import MapCoordinates from "./MapCoordinates";
import MapPlaceSearch from "./MapPlaceSearch";
import type { ExploreCopy } from "./copy";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

type PolygonDraft = { anchor: Point | null; corners: Point[] };

export default function StopMapEditor({ stop, stops, waypoints, copy, placeStop, changeRadius, changePolygon, showRouteLine, walkingRoute }: {
  stop: GuideStop;
  stops: GuideStop[];
  waypoints?: GuideWaypoint[];
  showRouteLine?: boolean;
  walkingRoute?: string[];
  copy: ExploreCopy;
  placeStop: (point: Point) => void;
  changeRadius: (meters: number) => void;
  changePolygon: (polygon: Point[] | undefined) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const ui = waypointCopy(useLocale());
  const [searchCenter, setSearchCenter] = useState<{ point: Point; zoom: number } | null>(() =>
    stop.point && !stop.arrivalPolygon ? circleView(stop.point, stopRadius(stop)) : null);
  const [draft, setDraft] = useState<PolygonDraft | null>(null);
  const [invalid, setInvalid] = useState(false);
  const radius = stopRadius(stop);
  const vertices = draft && draft.anchor === stop.point ? draft.corners : null;
  const circle = stop.arrivalPolygon || vertices ? null : stop.point;

  function pick(point: Point) {
    if (!vertices || !draft) {
      placeStop(point);
      return;
    }
    if (vertices.length >= MAX_ZONE_CORNERS || vertices.some(vertex => vertex.lat === point.lat && vertex.lng === point.lng)) return;
    setDraft({ ...draft, corners: [...vertices, point] });
    setInvalid(false);
  }

  function finishPolygon() {
    if (!vertices || !validArrivalPolygon(vertices)) {
      setInvalid(true);
      return;
    }
    changePolygon(vertices);
    setDraft(null);
  }

  function drawCircle() {
    setDraft(null);
    setInvalid(false);
    if (stop.arrivalPolygon) changePolygon(undefined);
  }

  function drawPolygon() {
    if (vertices) return;
    setDraft({ anchor: stop.point, corners: [] });
    setInvalid(false);
  }

  return <div className="explore-view-map" ref={panel}>
    <div className="explore-map-tools">
      <MapCoordinates key={JSON.stringify(stop.point)} compact point={stop.point} copy={copy} onChange={point => {
        if (!point) return;
        placeStop(point);
        setSearchCenter(stop.arrivalPolygon ? { point, zoom: 16 } : circleView(point, radius));
      }} />
      <MapPlaceSearch copy={copy} onSelect={(point, zoom) => setSearchCenter({ point, zoom })} />
    </div>
    {circle && <RadiusControl meters={radius} onChange={changeRadius} />}
    <GuideMap stops={stops} waypoints={waypoints} waypointLabel={item => waypointLabel(item, ui)}
      showRouteLine={showRouteLine} walkingRoute={walkingRoute} onPick={pick} label={copy.mapLabel} highlighted={stop.id} mapCopy={copy}
      idle={vertices ? undefined : circle ? copy.dragRadius : copy.place}
      unavailable={copy.mapError} fullscreenPanel={panel}
      searchCenter={searchCenter} polygonDraft={vertices}
      polygonFinish={vertices && vertices.length >= 3 ? { point: vertices[0], onClose: finishPolygon } : undefined}
      drawControls={{ shape: vertices || stop.arrivalPolygon ? "polygon" : "circle", onCircle: drawCircle, onPolygon: drawPolygon }}
      radiusEditor={circle ? { point: circle, meters: radius, label: copy.stopRadius, hint: copy.dragRadius, onChange: changeRadius } : undefined} />
    {vertices && <div className="explore-map-zone">
      <div className="explore-actions">
        <button type="button" disabled={vertices.length < 3} onClick={finishPolygon}>{copy.finishPolygon}</button>
        <button type="button" disabled={!vertices.length} onClick={() => {
          if (draft) setDraft({ ...draft, corners: vertices.slice(0, -1) });
          setInvalid(false);
        }}>{copy.undoCorner}</button>
        <button type="button" onClick={() => { setDraft(null); setInvalid(false); }}>{copy.cancelPolygon}</button>
      </div>
      <p role="status">{vertices.length + " / " + MAX_ZONE_CORNERS + " " + copy.polygonCorners}</p>
      {invalid ? <p role="alert">{copy.invalidPolygon}</p> : <p>{copy.polygonHint}</p>}
    </div>}
  </div>;
}
