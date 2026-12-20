"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useRef, useState } from "react";
import { ArrowLeft, Footprints, MoveRight, Plus, Signpost, Trash2 } from "lucide-react";
import { useLocale } from "next-intl";
import { speechHeaders } from "@/lib/audio/headers.client";
import { readWalkingRoute, walkingDistanceText, walkingMeters } from "@/lib/explore/walkingRoute";
import { DEFAULT_STOP_RADIUS, MAX_WAYPOINT_NOTE, MAX_WAYPOINTS, WAYPOINT_KINDS,
  type GuideStop, type GuideWaypoint, type Point, type WaypointKind } from "@/lib/explore/guide";
import { circleView, routeSegments } from "@/lib/explore/routeMap";
import { waypointTouchesRoute } from "@/lib/explore/routeMapChecks";
import { waypointCopy, waypointIcons, waypointLabel } from "./waypointCopy";
import { RadiusControl } from "./RadiusControl";
import type { ExploreCopy } from "./copy";
import MapCoordinates from "./MapCoordinates";
import MapPlaceSearch from "./MapPlaceSearch";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

export default function RouteMapEditor({
  stops, stop, copy, disabled, selectStop, placeStop, openStopMap, showRouteLine, walkingRoute, onLineChange, onBusy,
  initialWaypoint, waypoints = [], onWaypoints,
}: {
  stops: GuideStop[];
  initialWaypoint?: string;
  waypoints?: GuideWaypoint[];
  onWaypoints: (items: GuideWaypoint[]) => void;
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
  const ui = waypointCopy(locale);
  const initial = waypoints.find(item => item.id === initialWaypoint);
  // undefined edits regular stops. An empty id arms exactly one new pin.
  const [waypointId, setWaypointId] = useState(initial?.id);
  const [nextKind, setNextKind] = useState<WaypointKind>("crossing");
  const editingWaypoints = waypointId !== undefined;
  const waypoint = waypoints.find(item => item.id === waypointId);
  const kind = waypoint?.kind ?? nextKind;
  const Icon = waypointIcons[kind];
  const canAdd = waypoints.length < MAX_WAYPOINTS;
  const focusPoint = editingWaypoints ? waypoint?.point : stop.point;
  const legs = useMemo(() => walkingRoute?.length ? routeSegments(stops, walkingRoute) : [], [stops, walkingRoute]);
  const offRoute = waypoint && legs.length > 0 && !waypointTouchesRoute(waypoint, legs);
  const pinLabel = useCallback((item: GuideWaypoint) => waypointLabel(item, ui), [ui]);
  const [calculating, setCalculating] = useState(false);
  const [problem, setProblem] = useState("");
  const placed = stops.length >= 2 && stops.every(item => item.point);
  const distance = walkingRoute?.length ? walkingMeters(walkingRoute) : 0;
  const panel = useRef<HTMLDivElement>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [searchCenter, setSearchCenter] = useState<{ point: Point; zoom: number } | null>(() =>
    initial ? circleView(initial.point, initial.radiusMeters) : null);
  function patchWaypoint(id: string, patch: Partial<GuideWaypoint>) {
    if (disabled) return;
    onWaypoints(waypoints.map(item => item.id === id ? { ...item, ...patch } : item));
  }
  function place(point: Point) {
    if (disabled) return;
    if (!editingWaypoints) return placeStop(stop.id, point);
    if (waypoint) return patchWaypoint(waypoint.id, { point });
    if (!canAdd) return;
    const id = crypto.randomUUID();
    onWaypoints([...waypoints, { id, point, kind, radiusMeters: DEFAULT_STOP_RADIUS, note: "" }]);
    setWaypointId(id);
  }
  function removeWaypoint() {
    if (!waypoint || disabled || !window.confirm(ui.confirm)) return;
    onWaypoints(waypoints.filter(item => item.id !== waypoint.id));
    setWaypointId(undefined);
  }
  function adjustWaypoint(radiusMeters: number) {
    if (waypoint) patchWaypoint(waypoint.id, { radiusMeters });
  }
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
    {!editingWaypoints ? <div className="explore-actions explore-route-map-actions">
      <label>{copy.routeMapStop}
        <select value={stop.id} disabled={disabled} onChange={event => selectStop(event.target.value)}>
          {stops.map((item, index) => <option key={item.id} value={item.id}>
            {index + 1}. {item.title.trim() || copy.stop}{item.point ? "" : " · " + copy.routeMapUnplaced}
          </option>)}
        </select>
      </label>
      <button type="button" disabled={disabled} onClick={() => openStopMap(stop.id)}>{copy.routeMapEdit}</button>
      <button type="button" disabled={disabled || (!waypoints.length && !stops.some(item => item.point))} onClick={() => {
        setSearchCenter(null);
        setFitRequest(request => request + 1);
      }}>{copy.routeMapFit}</button>
      <button type="button" className="tour-waypoint-open" disabled={disabled}
        onClick={() => setWaypointId(canAdd ? "" : waypoints[0].id)}>
        <Signpost size={17} aria-hidden />{ui.waypoints}{waypoints.length > 0 && <span>{waypoints.length}</span>}
      </button>
    </div> : <div className="tour-waypoint-tools">
      <div className="tour-waypoint-row">
        <button type="button" onClick={() => setWaypointId(undefined)}><ArrowLeft size={16} aria-hidden />{ui.back}</button>
        {waypoints.length > 0 && <select aria-label={ui.choose} value={waypoint?.id ?? ""} onChange={event => {
          const item = waypoints.find(item => item.id === event.target.value);
          setWaypointId(event.target.value);
          if (item) setSearchCenter(circleView(item.point, item.radiusMeters));
        }}>
          <option value="" disabled={!canAdd}>{ui.add}</option>
          {waypoints.map((item, i) => <option key={item.id} value={item.id}>
            {i + 1}. {pinLabel(item)}
          </option>)}
        </select>}
        {!waypoints.length && <strong>{ui.add}</strong>}
        {waypoint && <>
          <button type="button" disabled={!canAdd} onClick={() => setWaypointId("")}><Plus size={16} aria-hidden />{ui.add}</button>
          <button type="button" className="tour-waypoint-remove" aria-label={ui.remove} title={ui.remove}
            onClick={removeWaypoint}><Trash2 size={16} aria-hidden /></button>
        </>}
      </div>
      <div className="tour-waypoint-fields">
        <label><span><Icon size={16} aria-hidden />{ui.kind}</span>
          <select value={kind} onChange={event => {
            const value = WAYPOINT_KINDS[event.target.selectedIndex];
            if (waypoint) patchWaypoint(waypoint.id, { kind: value });
            else setNextKind(value);
          }}>
            {WAYPOINT_KINDS.map(value => <option key={value} value={value}>{ui.kinds[value]}</option>)}
          </select>
        </label>
        {waypoint ? <label>{ui.note}<input dir="auto" maxLength={MAX_WAYPOINT_NOTE} placeholder={ui.hint}
          value={waypoint.note} onChange={event => patchWaypoint(waypoint.id, { note: event.target.value })} /></label>
          : <strong role="status">{ui.pick}</strong>}
      </div>
      {waypoint && <>
        <RadiusControl meters={waypoint.radiusMeters} onChange={adjustWaypoint} />
        <small>{ui.edit}</small>
        {offRoute && <strong role="status">{ui.offRoute}</strong>}
        {!canAdd && <small>{ui.limit}</small>}
      </>}
    </div>}
    <div className="explore-map-tools">
      <MapCoordinates key={JSON.stringify([waypointId, stop.id, focusPoint])} compact point={focusPoint ?? null} copy={copy} onChange={point => {
        if (!point) return;
        place(point);
        setSearchCenter(editingWaypoints ? circleView(point, waypoint?.radiusMeters ?? DEFAULT_STOP_RADIUS) : { point, zoom: 16 });
      }} />
      <MapPlaceSearch copy={copy} onSelect={(point, zoom) => setSearchCenter({ point, zoom })} />
    </div>
    {!editingWaypoints && <div className="explore-route-line">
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
          <strong role="status">{walkingDistanceText(distance, locale)}</strong>
          <small>{copy.walkingReview}</small>
        </> : <>
          <small>{placed ? copy.walkingNotice : copy.walkingMissing}</small>
          <button type="button" disabled={!placed || disabled} onClick={calculate}>
            {calculating ? copy.walkingBusy : copy.walkingCalculate}
          </button>
        </>}
        {problem && <small role="alert">{problem}</small>}
      </div>}
    </div>}
    <GuideMap stops={stops} highlighted={editingWaypoints ? undefined : stop.id} label={copy.mapLabel} mapCopy={copy}
      waypoints={waypoints} highlightedWaypoint={waypoint?.id} waypointLabel={pinLabel}
      onWaypoint={disabled ? undefined : setWaypointId}
      onMoveWaypoint={disabled || !editingWaypoints ? undefined : (id, point) => { patchWaypoint(id, { point }); setWaypointId(id); }}
      radiusEditor={waypoint && !disabled ? { point: waypoint.point, meters: waypoint.radiusMeters,
        label: copy.stopRadius, hint: copy.dragRadius, onChange: adjustWaypoint } : undefined}
      onStop={disabled || editingWaypoints ? undefined : selectStop} stopLabel={stopLabel}
      onMoveStop={disabled || editingWaypoints ? undefined : movePin}
      onPick={!disabled && !focusPoint ? place : undefined}
      showRouteLine={showRouteLine} walkingRoute={walkingRoute} fitRequest={fitRequest} searchCenter={searchCenter}
      fullscreenPanel={panel} idle={editingWaypoints ? waypoint ? copy.dragRadius : undefined
        : stop.point ? copy.routeMapDrag : copy.routeMapPlace} unavailable={copy.mapError} />
  </div>;
}
