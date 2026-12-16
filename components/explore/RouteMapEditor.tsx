"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import type { GuideStop, Point } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";
import MapCoordinates from "./MapCoordinates";
import MapPlaceSearch from "./MapPlaceSearch";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

export default function RouteMapEditor({
  stops, stop, copy, disabled, selectStop, placeStop, openStopMap, showRouteLine, onLineChange,
}: {
  stops: GuideStop[];
  stop: GuideStop;
  copy: ExploreCopy;
  disabled: boolean;
  selectStop: (id: string) => void;
  placeStop: (id: string, point: Point) => void;
  openStopMap: (id: string) => void;
  showRouteLine: boolean;
  onLineChange: (visible: boolean) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [searchCenter, setSearchCenter] = useState<{ point: Point; zoom: number } | null>(null);
  const movePin = useCallback((id: string, point: Point) => {
    placeStop(id, point);
    selectStop(id);
  }, [placeStop, selectStop]);
  const stopLabel = useCallback((item: GuideStop, number: number) => copy.routeMapSelect
    .replace("{number}", String(number)).replace("{title}", () => item.title.trim() || copy.stop), [copy.routeMapSelect, copy.stop]);

  return <div className="explore-view-map" ref={panel}>
    <div className="explore-actions explore-route-map-actions">
      <label>{copy.routeMapStop}
        <select value={stop.id} disabled={disabled} onChange={event => selectStop(event.target.value)}>
          {stops.map((item, index) => <option key={item.id} value={item.id}>
            {index + 1}. {item.title.trim() || copy.stop}{item.point ? "" : " · " + copy.routeMapUnplaced}
          </option>)}
        </select>
      </label>
      <button type="button" disabled={disabled} onClick={() => openStopMap(stop.id)}>{copy.routeMapEdit}</button>
      <button type="button" disabled={disabled || !stops.some(item => item.point)} onClick={() => {
        setSearchCenter(null);
        setFitRequest(request => request + 1);
      }}>{copy.routeMapFit}</button>
    </div>
    <div className="explore-map-tools">
      <MapCoordinates key={JSON.stringify([stop.id, stop.point])} compact point={stop.point} copy={copy} onChange={point => {
        if (!point) return;
        placeStop(stop.id, point);
        setSearchCenter({ point, zoom: 16 });
      }} />
      <MapPlaceSearch copy={copy} onSelect={(point, zoom) => setSearchCenter({ point, zoom })} />
    </div>
    <label className="explore-choice">
      <input type="checkbox" checked={showRouteLine} disabled={disabled} onChange={event => onLineChange(event.target.checked)} />
      {copy.routeLine}
    </label>
    <GuideMap stops={stops} highlighted={stop.id} label={copy.mapLabel} mapCopy={copy}
      onStop={disabled ? undefined : selectStop} stopLabel={stopLabel} onMoveStop={disabled ? undefined : movePin}
      onPick={!disabled && !stop.point ? point => placeStop(stop.id, point) : undefined}
      showRouteLine={showRouteLine} fitRequest={fitRequest} searchCenter={searchCenter}
      fullscreenPanel={panel} idle={stop.point ? copy.routeMapDrag : copy.routeMapPlace} unavailable={copy.mapError} />
  </div>;
}
