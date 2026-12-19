"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { Footprints, MoveRight } from "lucide-react";
import { useLocale } from "next-intl";
import { speechHeaders } from "@/lib/audio/headers.client";
import { readWalkingRoute, walkingMeters } from "@/lib/explore/walkingRoute";
import type { GuideStop, Point } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";
import MapCoordinates from "./MapCoordinates";
import MapPlaceSearch from "./MapPlaceSearch";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

export default function RouteMapEditor({
  stops, stop, copy, disabled, selectStop, placeStop, openStopMap, showRouteLine, walkingRoute, onLineChange, onBusy,
}: {
  stops: GuideStop[];
  stop: GuideStop;
  copy: ExploreCopy;
  disabled: boolean;
  selectStop: (id: string) => void;
  placeStop: (id: string, point: Point) => void;
  openStopMap: (id: string) => void;
  showRouteLine: boolean;
  walkingRoute?: string[];
  onLineChange: (visible: boolean, walkingRoute?: string[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  const locale = useLocale();
  const [calculating, setCalculating] = useState(false);
  const [problem, setProblem] = useState("");
  const placed = stops.length >= 2 && stops.every(item => item.point);
  const distance = walkingRoute?.length ? walkingMeters(walkingRoute) : 0;
  const distanceLabel = distance < 1000 ? Math.round(distance) + " m"
    : (distance / 1000).toLocaleString(locale, { maximumFractionDigits: 1 }) + " km";
  const panel = useRef<HTMLDivElement>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [searchCenter, setSearchCenter] = useState<{ point: Point; zoom: number } | null>(null);
  const movePin = useCallback((id: string, point: Point) => {
    placeStop(id, point);
    selectStop(id);
  }, [placeStop, selectStop]);
  const stopLabel = useCallback((item: GuideStop, number: number) => copy.routeMapSelect
    .replace("{number}", String(number)).replace("{title}", () => item.title.trim() || copy.stop), [copy.routeMapSelect, copy.stop]);

  async function calculate() {
    if (!placed || disabled || calculating) return;
    const points = stops.map(item => item.point);
    setProblem("");
    setCalculating(true);
    onBusy(true);
    try {
      const response = await fetch("/api/explore/walking-route", {
        method: "POST", headers: await speechHeaders(), body: JSON.stringify({ points }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) {
        setProblem(response.status === 422 ? copy.walkingError : copy.walkingWait);
        return;
      }
      const legs = readWalkingRoute((await response.json()).legs, points);
      if (!legs.length) throw new Error("Missing walking route");
      onLineChange(true, legs);
      setSearchCenter(null);
      setFitRequest(request => request + 1);
    } catch {
      setProblem(copy.walkingWait);
    } finally {
      onBusy(false);
      setCalculating(false);
    }
  }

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
    <div className="explore-route-line">
      <label className="explore-choice">
        <input type="checkbox" checked={showRouteLine} disabled={disabled} onChange={event => {
          setProblem("");
          onLineChange(event.target.checked);
        }} />
        {copy.routeLine}
      </label>
      {showRouteLine && <div className="explore-route-modes" role="group" aria-label={copy.routeLine}>
        <button type="button" aria-pressed={!walkingRoute} disabled={disabled}
          onClick={() => { setProblem(""); onLineChange(true); }}>
          <MoveRight size={15} aria-hidden />{copy.directLine}
        </button>
        <button type="button" aria-pressed={!!walkingRoute} disabled={disabled}
          onClick={() => { if (!walkingRoute) onLineChange(true, []); }}>
          <Footprints size={15} aria-hidden />{copy.walkingLine}<span className="explore-walking-beta" aria-hidden>Beta</span>
        </button>
      </div>}
      {walkingRoute && <div className="explore-route-calculation">
        {walkingRoute.length ? <>
          <strong role="status">{distanceLabel}</strong>
          <small>{copy.walkingReview}</small>
        </> : <>
          <small>{placed ? copy.walkingNotice : copy.walkingMissing}</small>
          <button type="button" disabled={!placed || disabled} onClick={calculate}>
            {calculating ? copy.walkingBusy : copy.walkingCalculate}
          </button>
        </>}
        {problem && <small role="alert">{problem}</small>}
      </div>}
    </div>
    <GuideMap stops={stops} highlighted={stop.id} label={copy.mapLabel} mapCopy={copy}
      onStop={disabled ? undefined : selectStop} stopLabel={stopLabel} onMoveStop={disabled ? undefined : movePin}
      onPick={!disabled && !stop.point ? point => placeStop(stop.id, point) : undefined}
      showRouteLine={showRouteLine} walkingRoute={walkingRoute} fitRequest={fitRequest} searchCenter={searchCenter}
      fullscreenPanel={panel} idle={stop.point ? copy.routeMapDrag : copy.routeMapPlace} unavailable={copy.mapError} />
  </div>;
}
