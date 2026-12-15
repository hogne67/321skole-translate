"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { stopRadius } from "@/lib/explore/arrival";
import { MAX_ZONE_CORNERS, validArrivalPolygon } from "@/lib/explore/arrivalPolygon";
import { checkedPoint, MAX_STOP_RADIUS, MIN_STOP_RADIUS, type GuideStop, type Point } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

type Place = { point: Point; name: string; context: string };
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
  const pendingSearch = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [searchStatus, setSearchStatus] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchCenter, setSearchCenter] = useState<Point | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [draft, setDraft] = useState<PolygonDraft | null>(null);
  const [invalid, setInvalid] = useState(false);
  const radius = stopRadius(stop);
  const vertices = draft && draft.anchor === stop.point ? draft.corners : null;
  const circle = stop.arrivalPolygon || vertices ? null : stop.point;

  useEffect(() => () => {
    const controller = pendingSearch.current;
    pendingSearch.current = null;
    controller?.abort();
  }, []);

  async function search(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    if (!term || searching) return;
    setSearching(true);
    setPlaces([]);
    setSearchStatus("");
    const controller = new AbortController();
    pendingSearch.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const params = new URLSearchParams({ sok: term, treffPerSide: "8", side: "1" });
      const response = await fetch("https://ws.geonorge.no/stedsnavn/v1/navn?" + params, {
        signal: controller.signal, referrerPolicy: "no-referrer", credentials: "omit",
      });
      if (!response.ok) throw new Error("Place lookup unavailable");
      const data: { navn?: Array<{
        skrivemåte?: string;
        navneobjekttype?: string;
        kommuner?: Array<{ kommunenavn?: string }>;
        representasjonspunkt?: { nord?: number; øst?: number };
      }> } = await response.json();
      if (controller.signal.aborted) return;
      const results = (data.navn ?? []).flatMap(match => {
        const { nord, øst } = match.representasjonspunkt ?? {};
        const point = typeof nord === "number" && typeof øst === "number" ? checkedPoint(nord, øst) : null;
        const municipality = match.kommuner?.[0]?.kommunenavn;
        const context = [match.navneobjekttype, municipality !== match.skrivemåte && municipality].filter(Boolean).join(" · ");
        return point && match.skrivemåte ? [{ point, name: match.skrivemåte, context }] : [];
      });
      setPlaces(results);
      if (!results.length) setSearchStatus(copy.noPlaces);
    } catch {
      if (pendingSearch.current === controller) setSearchStatus(copy.placeSearchError);
    } finally {
      window.clearTimeout(timeout);
      if (pendingSearch.current === controller) {
        pendingSearch.current = null;
        setSearching(false);
      }
    }
  }

  function pick(point: Point) {
    if (!vertices || !draft) {
      placeStop(point);
      return;
    }
    if (vertices.length >= MAX_ZONE_CORNERS) return;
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
      <div className="explore-map-search">
        <form className="explore-actions" onSubmit={search}>
          <label>{copy.placeSearch}<input type="search" maxLength={100} value={query}
            onChange={event => setQuery(event.target.value)} /></label>
          <button type="submit" disabled={searching || !query.trim()}>{searching ? copy.searchingPlaces : copy.searchPlaces}</button>
        </form>
        {searchStatus && <p role="status">{searchStatus}</p>}
        {places.length > 0 && <ul className="explore-place-results" aria-label={copy.placeResults}>
          {places.map(({ point, name, context }, index) => <li key={index}>
            <button type="button" onClick={() => {
              setSearchCenter({ ...point });
              setQuery(name);
              setPlaces([]);
            }}>{name}{context && " · " + context}</button>
          </li>)}
        </ul>}
      </div>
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
        {invalid && <p role="alert">{copy.invalidPolygon}</p>}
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
      idle={vertices ? copy.polygonHint : satellite ? copy.placeOnSatellite : copy.place}
      unavailable={copy.mapError} fullscreenPanel={panel}
      searchCenter={searchCenter} satellite={satellite} polygonDraft={vertices}
      radiusEditor={circle ? { point: circle, meters: radius, label: copy.dragRadius, onChange: changeRadius } : undefined} />
  </div>;
}
