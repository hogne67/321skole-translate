"use client";

import dynamic from "next/dynamic";
import { Footprints, Map as MapIcon, Volume2, VolumeX } from "lucide-react";
import { flushSync } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { buildWalkPreview } from "@/lib/explore/walkPreviewPath";
import { walkPreviewCopy } from "./walkPreviewCopy";
import type { Guide, GuideStop } from "@/lib/explore/guide";
import { nearestEnteredStop, type GuidePosition } from "@/lib/explore/arrival";
import { tourLanguageName } from "@/lib/explore/languageNames";
import type { ExploreCopy } from "./copy";
import { ExploreImage, type ExploreAudioControls } from "./ExploreStopMedia";
import { GuideStopCard } from "./GuideStopCard";
import { GuideAnswersProvider } from "./GuideAnswers";
import { GuideAnswerBook, GuideFinishNotice } from "./GuideAnswerBook";
import { ArrivalPlayer, type ArrivalControls } from "./ArrivalPlayer";

import { GuideWalk } from "./GuideWalk";
import { SharedStopTools, type SharedVisits } from "./SharedStopTools";
import { useGuidePositionWatch } from "./useGuidePositionWatch";
import { useWaypointNotice } from "./WaypointNotice";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

type ViewerProps = {
  guide: Guide; copy: ExploreCopy; initialLanguage?: string; onLanguage?: (code: string) => void; previewPace?: number;
  shared?: SharedVisits;
};

export default function GuideViewer(props: ViewerProps) {
  const viewer = <Viewer {...props} />;
  return props.shared ? viewer : <GuideAnswersProvider guide={props.guide}>{viewer}</GuideAnswersProvider>;
}

function Viewer({ guide, copy, initialLanguage, onLanguage, previewPace, shared }: ViewerProps) {
  const locale = useLocale();
  const ui = walkPreviewCopy(locale);
  const preview = useMemo(() => {
    if (previewPace === undefined) return;
    const path = buildWalkPreview(guide);
    return path ? { path, pace: previewPace } : undefined;
  }, [guide, previewPace]);
  const [selected, setSelected] = useState(initialLanguage ?? guide.language);
  const walkTrigger = useRef<HTMLButtonElement | null>(null);
  const [walking, setWalking] = useState<"live" | "silent" | "preview" | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapInView, setMapInView] = useState<boolean>();
  const [fullscreen, setFullscreen] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const [position, setPosition] = useState<GuidePosition | null>(null);
  const [centerRequest, setCenterRequest] = useState(0);
  const [locationError, setLocationError] = useState(false);
  const [mapStop, setMapStop] = useState<GuideStop | null>(null);
  const [imageOpenings, setImageOpenings] = useState<Record<string, number>>({});
  const panel = useRef<HTMLDivElement>(null);
  const mapActions = useRef<HTMLDivElement>(null);
  const arrivalPlayer = useRef<ArrivalControls>(null);
  const attempted = useRef(new Set<string>());
  const cards = useRef(new Map<string, HTMLLIElement>());
  const players = useRef(new Map<string, ExploreAudioControls>());
  const variants = Object.keys(guide.translations ?? {});
  const translation = guide.translations?.[selected];
  const language = translation ? selected : guide.language;
  const heading = translation ?? guide;
  const waypoints = useWaypointNotice(guide.waypoints, guide.language);
  const showMap = !!guide.waypoints?.length || guide.stops.some(stop => stop.point);
  const hasArrivalAudio = guide.stops.some(stop => stop.point && (stop.translations?.[language] ?? stop).audio);
  const entered = position && nearestEnteredStop(guide.stops, position);
  const uncertain = position && !entered && nearestEnteredStop(guide.stops, { ...position, accuracy: 0 });

  const pauseOtherStops = useCallback((id: string) => {
    for (const [stopId, player] of players.current) {
      if (stopId !== id) player.pause();
    }
  }, []);

  const playOnMap = useCallback((stop: GuideStop) => {
    const content = stop.translations?.[language] ?? stop;
    setMapStop(stop);
    if (!content.audio) {
      arrivalPlayer.current?.reset();
      return;
    }
    attempted.current.add(stop.id);
    pauseOtherStops("");
    arrivalPlayer.current?.play(content.audio);
  }, [language, pauseOtherStops]);

  function playArrival(at: GuidePosition) {
    const stop = nearestEnteredStop(guide.stops, at);
    if (stop && !attempted.current.has(stop.id) && (stop.translations?.[language] ?? stop).audio) playOnMap(stop);
  }

  useGuidePositionWatch(tracking, next => {
    waypoints.accept(next);
    if (shared) {
      const arrival = nearestEnteredStop(guide.stops, next);
      if (arrival) shared.visit(arrival.id);
    }
    setPosition(next);
    setLocationError(false);
    if (automatic) playArrival(next);
  }, denied => {
    waypoints.reset();
    setLocationError(true);
    setPosition(null);
    if (denied) {
      setTracking(false);
      setAutomatic(false);
    }
  });

  function startLocation() {
    setLocationError(!navigator.geolocation);
    if (!navigator.geolocation) return false;
    setTracking(true);
    return true;
  }

  function stopLocation() {
    waypoints.reset();
    setTracking(false);
    setAutomatic(false);
    setPosition(null);
    setLocationError(false);
  }

  function toggleAutomatic() {
    if (automatic) {
      arrivalPlayer.current?.pause();
      setAutomatic(false);
      return;
    }
    if (!tracking && !startLocation()) return;
    arrivalPlayer.current?.enable();
    setAutomatic(true);
    if (position) playArrival(position);
  }

  const focusStop = useCallback((id: string) => {
    const card = cards.current.get(id);
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    if (!mapOpen || !mapActions.current || !window.IntersectionObserver) return;
    // Keep the map mounted while reading a stop, so returning preserves GPS and zoom.
    const observer = new IntersectionObserver(([entry]) => {
      setMapInView(entry.intersectionRatio >= 0.5);
    }, { rootMargin: "-60px 0px 0px", threshold: 0.5 });
    observer.observe(mapActions.current);
    return () => observer.disconnect();
  }, [mapOpen]);

  function closeMap() {
    stopLocation();
    setMapStop(null);
    setMapOpen(false);
  }

  function startWalk(mode: "live" | "silent" | "preview", trigger: HTMLButtonElement) {
    walkTrigger.current = trigger;
    closeMap();
    arrivalPlayer.current?.reset();
    pauseOtherStops("");
    // Mount and prime the walk player within the tap, before the first GPS callback.
    if (mode === "live") flushSync(() => setWalking(mode));
    else setWalking(mode);
  }

  function goToMap() {
    setMapOpen(true);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    });
  }

  const openStop = useCallback((id: string) => {
    const stop = guide.stops.find(item => item.id === id);
    if (stop) setImageOpenings(current => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
    if (fullscreen && stop) {
      arrivalPlayer.current?.enable();
      playOnMap(stop);
      return;
    }
    arrivalPlayer.current?.pause();
    pauseOtherStops(id);
    const player = players.current.get(id);
    if (player) {
      attempted.current.add(id);
      player.play();
    }
    focusStop(id);
  }, [focusStop, fullscreen, guide.stops, pauseOtherStops, playOnMap]);

  const stopLabel = useCallback((stop: GuideStop, number: number) => {
    const content = stop.translations?.[language] ?? stop;
    const label = content.audio ? copy.mapPlayStop : copy.mapOpenStop;
    return label.replace("{number}", String(number)).replace("{title}", () => content.title.trim() || copy.stop);
  }, [copy, language]);

  return (
    <article className="explore-guide">
      {variants.length > 0 && (
        <label className="explore-view-language explore-no-print">{copy.guideLanguage}
          <select className="tour-language-name" value={language} onChange={event => {
            arrivalPlayer.current?.reset();
            setMapStop(null);
            setSelected(event.target.value);
            onLanguage?.(event.target.value);
          }}>
            {[guide.language, ...variants].map(code => <option key={code} value={code}>{tourLanguageName(code)}</option>)}
          </select>
        </label>
      )}
      {walking && <GuideWalk guide={guide} language={language} copy={copy} initialAudio={walking !== "silent"} shared={shared}
        hasArrivalAudio={hasArrivalAudio} preview={walking === "preview" ? preview : undefined} onClose={() => {
        setWalking(null);
        requestAnimationFrame(() => walkTrigger.current?.focus({ preventScroll: true }));
      }} />}
      {previewPace !== undefined && <div className="walk-preview-entry explore-no-print">
        <button type="button" disabled={!preview} aria-haspopup="dialog" onClick={event => startWalk("preview", event.currentTarget)}>
          <Footprints size={18} aria-hidden />{ui.title}
        </button>
        <small>{preview ? ui.simulation + " · " + (preview.path.walking ? copy.walkingLine : copy.directLine)
          : guide.walkingRoute?.length === 0 ? copy.walkingRefresh : ui.needsMap}</small>
      </div>}
      <header lang={language} dir="auto">
        {guide.coverImage && <div className="explore-cover-picture"><ExploreImage source={guide.coverImage} alt="" /></div>}
        <p className="explore-eyebrow">{copy.level} · {guide.level}</p>
        <h2>{heading.title.trim() || copy.untitled}</h2>
        {heading.description && <p>{heading.description}</p>}
        {showMap && <div className="explore-walk-starts explore-no-print" lang={locale} dir="auto">
          <button type="button" className="explore-start-walk" aria-haspopup="dialog"
            onClick={event => startWalk(hasArrivalAudio ? "live" : "silent", event.currentTarget)}>
            {hasArrivalAudio ? <><Volume2 size={18} aria-hidden />{copy.startWalkAudio}</> : <><MapIcon size={18} aria-hidden />{copy.startWalk}</>}
          </button>
          {hasArrivalAudio && <button type="button" aria-haspopup="dialog"
            onClick={event => startWalk("silent", event.currentTarget)}><VolumeX size={18} aria-hidden />{copy.startWalkSilent}</button>}
        </div>}
      </header>
      {!shared && <GuideAnswerBook guide={guide} language={language} onStop={focusStop} />}
      {!walking && <GuideFinishNotice guide={guide} language={language} onStop={focusStop}
        allVisited={shared?.visited.size === guide.stops.length} />}
      {shared && <SharedStopTools guide={guide} shared={shared} language={language} onStart={() => {
        pauseOtherStops("");
        arrivalPlayer.current?.pause();
      }} />}
      {(showMap || guide.stops.length > 1) && !fullscreen && <nav className="explore-guide-jump explore-no-print" aria-label={copy.routeOverview}>
        {showMap && <button type="button" onClick={mapOpen && mapInView ? closeMap : goToMap}>
          <MapIcon size={18} aria-hidden />
          {mapOpen ? (mapInView ? copy.hideMap : copy.backToMap) : copy.showMap}
        </button>}
        {guide.stops.length > 1 && <select aria-label={copy.jumpToStop} value="" onChange={event => {
          const id = event.target.value;
          setImageOpenings(current => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
          focusStop(id);
        }}>
          <option value="" disabled>{copy.jumpToStop}</option>
          {guide.stops.map((stop, index) => <option key={stop.id} value={stop.id}>
            {shared?.visited.has(stop.id) ? "✓ " : ""}{index + 1} · {(stop.translations?.[language] ?? stop).title.trim() || copy.stop}
          </option>)}
        </select>}
      </nav>}
      {showMap && <div className="explore-view-map explore-no-print" ref={panel} tabIndex={-1} data-open={mapOpen}>
        <div className="explore-actions" ref={mapActions}>
          {!fullscreen && <button type="button" className={mapInView !== undefined ? "explore-inline-toggle" : undefined}
            aria-expanded={mapOpen} onClick={mapOpen ? closeMap : () => setMapOpen(true)}>
            {mapOpen ? copy.hideMap : copy.showMap}
          </button>}
          {mapOpen && <>
            <button type="button" aria-pressed={tracking} onClick={tracking ? stopLocation : startLocation}>
              {tracking ? copy.hideLocation : copy.location}
            </button>
            {position && <button type="button" onClick={() => setCenterRequest(value => value + 1)}>{copy.centerLocation}</button>}
            <button type="button" aria-pressed={automatic} onClick={toggleAutomatic}>
              {automatic ? copy.stopAutoArrival : copy.autoArrival}
            </button>
          </>}
        </div>
        {mapOpen && <>
          {waypoints.notice}
          <GuideMap stops={guide.stops} {...waypoints.mapProps} showRouteLine={guide.showRouteLine} walkingRoute={guide.walkingRoute} position={position} centerRequest={centerRequest} highlighted={entered?.id} onStop={openStop} stopLabel={stopLabel}
            visited={shared?.visited} visitedLabel={copy.visited}
            fullscreenPanel={panel} onFullscreen={setFullscreen} mapCopy={copy}
            label={copy.mapLabel} idle={copy.mapView} unavailable={copy.mapViewError} />
          {entered ? <p role="status">{copy.arrival.replace("{title}", () => (entered.translations?.[language] ?? entered).title.trim() || copy.stop)}</p>
            : locationError ? <p role="status">{copy.locationError}</p>
            : tracking && !position ? <p role="status">{copy.locating}</p>
            : uncertain && automatic ? <p role="status">{copy.locationUncertain}</p> : null}
          <div hidden={!mapStop}>
            {mapStop && mapStop.id !== entered?.id && <strong>{(mapStop.translations?.[language] ?? mapStop).title.trim() || copy.stop}</strong>}
            <ArrivalPlayer copy={copy} ref={arrivalPlayer} onPlay={() => pauseOtherStops("")} />
          </div>
        </>}
      </div>}
      <ol className="explore-guide-stops">
        {guide.stops.map((stop, index) => <GuideStopCard key={stop.id} stop={stop} number={index + 1}
          language={language} originalLanguage={guide.language} copy={copy} imageOpening={imageOpenings[stop.id]}
          cardRef={node => {
            if (node) cards.current.set(stop.id, node);
            else cards.current.delete(stop.id);
          }}
          audioRef={player => {
            if (player) players.current.set(stop.id, player);
            else players.current.delete(stop.id);
          }}
          onPlay={() => {
            arrivalPlayer.current?.pause();
            pauseOtherStops(stop.id);
          }} />)}
      </ol>
      <GuideAnswerBook guide={guide} language={language} onStop={focusStop} bottom />
    </article>
  );
}
