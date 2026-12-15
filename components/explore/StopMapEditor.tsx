"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { stopRadius } from "@/lib/explore/arrival";
import { MAX_ZONE_CORNERS, validArrivalPolygon } from "@/lib/explore/arrivalPolygon";
import { MAX_STOP_RADIUS, MIN_STOP_RADIUS, type GuideStop, type Point } from "@/lib/explore/guide";
import MapPlaceSearch from "./MapPlaceSearch";
import type { ExploreCopy } from "./copy";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

type PolygonDraft = { anchor: Point; corners: Point[] };

export default function StopMapEditor({ stop, stops, copy, placeStop, changeRadius, changePolygon }: {
  stop: GuideStop;
  stops: GuideStop[];
  copy: ExploreCopy;
  placeStop: (point: Point) => void;
  changeRadius: (meters: number) => void;
  changePolygon: (polygon: Point[] | undefined) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [searchCenter, setSearchCenter] = useState<{ point: Point; zoom: number } | null>(null);
  const [satellite, setSatellite] = useState(false);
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

  return <div className="explore-view-map" ref={panel}>
    <div className="explore-map-tools">
      <MapPlaceSearch copy={copy} onSelect={(point, zoom) => setSearchCenter({ point, zoom })} />
      <button type="button" aria-pressed={satellite} onClick={() => setSatellite(value => !value)}>{copy.satellite}</button>
    </div>
    {stop.point && <div className="explore-map-zone">
      {vertices ? <>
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
      </> : <>
        {circle && <label>{copy.stopRadius} <output>{radius} m</output>
          <input type="range" min={MIN_STOP_RADIUS} max={MAX_STOP_RADIUS} value={radius}
            aria-label={copy.stopRadius} aria-valuetext={String(radius) + " m"}
            onChange={event => changeRadius(Number(event.target.value))} />
        </label>}
        <div className="explore-actions">
          <button type="button" onClick={() => {
            if (stop.point) setDraft({ anchor: stop.point, corners: [] });
            setInvalid(false);
          }}>{stop.arrivalPolygon ? copy.redrawPolygon : copy.drawPolygon}</button>
          {stop.arrivalPolygon && <button type="button" onClick={() => changePolygon(undefined)}>{copy.useCircle}</button>}
        </div>
      </>}
    </div>}
    <GuideMap stops={stops} onPick={pick} label={copy.mapLabel} highlighted={stop.id} mapCopy={copy}
      idle={vertices ? undefined : satellite ? copy.placeOnSatellite : copy.place}
      unavailable={copy.mapError} fullscreenPanel={panel}
      searchCenter={searchCenter} satellite={satellite} polygonDraft={vertices}
      polygonFinish={vertices && vertices.length >= 3 ? { point: vertices[0], onClose: finishPolygon } : undefined}
      radiusEditor={circle ? { point: circle, meters: radius, label: copy.dragRadius, onChange: changeRadius } : undefined} />
  </div>;
}
