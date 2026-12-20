"use client";

import dynamic from "next/dynamic";
import { useCallback, useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronDown, ChevronUp, MapPin, MapPinOff, Crosshair, Scan, Volume2, VolumeX, X } from "lucide-react";
import { useLocale } from "next-intl";
import { previewPoint } from "@/lib/explore/walkPreviewPath";
import { WalkPreviewToolbar, type WalkPreview } from "./WalkPreviewToolbar";
import { walkPreviewCopy } from "./walkPreviewCopy";
import type { Guide, GuideStop, Point } from "@/lib/explore/guide";
import { nearestEnteredStop, type GuidePosition } from "@/lib/explore/arrival";
import { WalkArrivals } from "@/lib/explore/walkArrivals";
import type { StopTask, TaskText } from "@/lib/explore/tasks";
import type { ExploreCopy } from "./copy";
import { GuideStopContent } from "./GuideStopCard";
import { ScanStopButton, type SharedVisits } from "./SharedStopTools";
import { withVisit } from "@/lib/explore/stopScan";
import { ArrivalPlayer, type ArrivalControls } from "./ArrivalPlayer";
import { useGuidePositionWatch } from "./useGuidePositionWatch";
import { useWaypointNotice } from "./WaypointNotice";
import "./guideWalk.css";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });
type SheetSize = "small" | "medium" | "large";

export function GuideWalk({ guide, language, copy, onClose, preview, initialAudio, hasArrivalAudio, shared }: {
  guide: Guide; language: string; copy: ExploreCopy; onClose: () => void; preview?: WalkPreview;
  initialAudio: boolean; hasArrivalAudio: boolean;
  shared?: SharedVisits;
}) {
  const ui = walkPreviewCopy(useLocale());
  const waypoints = useWaypointNotice(guide.waypoints, guide.language);
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<ArrivalControls>(null);
  const body = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const contentId = useId();
  const [tracking, setTracking] = useState(!preview);
  const [autoAudio, setAutoAudio] = useState(initialAudio);
  const [position, setPosition] = useState<GuidePosition | null>(() => preview ? previewPoint(preview.path, 0) : null);
  const [started, setStarted] = useState(false);
  const resumeTrack = useRef(false);
  const [mapTarget, setMapTarget] = useState<{ point: Point; zoom: number } | null>(null);
  const [centerRequest, setCenterRequest] = useState(0);
  const [following, setFollowing] = useState(true);
  const [showAllRequest, setShowAllRequest] = useState(0);
  const [gpsError, setGpsError] = useState(false);
  const [selected, setSelected] = useState("");
  const selectedId = useRef("");
  const arrivals = useRef(new WalkArrivals());
  const [localVisits, setVisited] = useState<ReadonlySet<string>>(() => new Set());
  const visited = shared?.visited ?? localVisits;
  const stopCount = shared ? guide.stops.length : guide.stops.filter(item => item.point).length;
  const uncertain = !preview && position && position.accuracy > 0 && !nearestEnteredStop(guide.stops, position)
    ? nearestEnteredStop(guide.stops, { ...position, accuracy: 0 }) : null;
  const [size, setSize] = useState<SheetSize>("medium");
  const [answers, setAnswers] = useState(new Map<string, string>());
  const drag = useRef<{ y: number; height: number; id: number } | null>(null);
  const moved = useRef(false);
  const stopIndex = guide.stops.findIndex(item => item.id === selected);
  const stop = guide.stops[stopIndex];
  const hasPhotos = !!(stop?.image || stop?.gallery?.length);
  const localized = stop?.translations?.[language];
  const content = localized ?? stop;

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    if (!preview && initialAudio) player.current?.enable();
    return () => element?.close();
  }, [initialAudio, preview]);

  const activate = useCallback((item: GuideStop) => {
    if (selectedId.current !== item.id) {
      resumeTrack.current = false;
      player.current?.reset();
      selectedId.current = item.id;
      setSelected(item.id);
    }
    setSize("medium");
    body.current?.scrollTo(0, 0);
  }, []);

  function acceptPosition(next: GuidePosition) {
    setPosition(next);
    waypoints.accept(next);
    setGpsError(false);
    const arrival = arrivals.current.enter(guide.stops, next);
    if (!arrival) return;
    const { stop, first } = arrival;
    if (first) {
      if (shared) shared.visit(stop.id);
      else setVisited(previous => withVisit(previous, stop.id));
      activate(stop);
    }
    // On return, leave open tasks alone. Only retry unheard audio on the current stop.
    if (autoAudio && selectedId.current === stop.id && arrivals.current.canPlay(stop.id)) {
      const audio = (stop.translations?.[language] ?? stop).audio;
      if (audio) player.current?.play(audio);
    }
  }

  useGuidePositionWatch(!preview && tracking, acceptPosition, denied => {
    waypoints.reset();
    arrivals.current.leave();
    setGpsError(true);
    setPosition(null);
    if (denied) setTracking(false);
  });

  function seek(next: GuidePosition, restart: boolean) {
    waypoints.reset();
    player.current?.reset();
    if (autoAudio) player.current?.enable();
    resumeTrack.current = false;
    // Allow a deliberate rewind to test the subsequent arrivals again.
    arrivals.current = new WalkArrivals();
    selectedId.current = "";
    setSelected("");
    setStarted(true);
    if (restart) {
      setAnswers(new Map());
      setVisited(new Set());
    }
    setFollowing(true);
    setCenterRequest(value => value + 1);
    acceptPosition(next);
  }

  function closeWalk() {
    player.current?.reset();
    onClose();
  }

  const openPin = useCallback((id: string) => {
    const item = guide.stops.find(candidate => candidate.id === id);
    if (item) {
      setFollowing(false);
      activate(item);
    }
  }, [activate, guide.stops]);

  const pinLabel = useCallback((item: GuideStop, number: number) => copy.mapOpenStop
    .replace("{number}", String(number))
    .replace("{title}", () => (item.translations?.[language] ?? item).title || copy.stop), [copy, language]);

  function chooseStop(id: string) {
    const item = guide.stops.find(candidate => candidate.id === id);
    if (!item) return;
    setFollowing(false);
    activate(item);
    if (item.point) setMapTarget({ point: item.point, zoom: 16 });
  }

  function toggleLocation() {
    waypoints.reset();
    arrivals.current.leave();
    setGpsError(false);
    setPosition(null);
    setFollowing(!tracking);
    setTracking(!tracking);
  }

  function toggleSound() {
    if (autoAudio) pauseTrack();
    else {
      player.current?.enable();
      if (selected && content?.audio && (resumeTrack.current || arrivals.current.canPlay(selected))) {
        player.current?.play(content.audio);
      }
      resumeTrack.current = false;
    }
    setAutoAudio(!autoAudio);
  }

  function pauseTrack() {
    if (player.current?.pause()) resumeTrack.current = true;
  }

  function moveSheet(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId || !viewport.current) return;
    const delta = start.y - event.clientY;
    if (Math.abs(delta) < 6 && !moved.current) return;
    moved.current = true;
    const max = viewport.current.clientHeight * .86;
    const height = Math.max(60, Math.min(max, start.height + delta));
    sheet.current?.style.setProperty("--drag-height", height + "px");
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, cancel = false) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    if (moved.current && !cancel && viewport.current) {
      const ratio = (start.height + start.y - event.clientY) / viewport.current.clientHeight;
      setSize(ratio > (hasPhotos ? .67 : .60) ? "large" : ratio < (hasPhotos ? .30 : .24) ? "small" : "medium");
    }
    drag.current = null;
    sheet.current?.style.removeProperty("--drag-height");
  }

  function answerTask(task: StopTask, text: TaskText) {
    const key = JSON.stringify([selected, task.id]);
    const answer = answers.get(key) ?? "";
    const update = (value: string) => setAnswers(previous => new Map(previous).set(key, value));
    if (text.options.length) return <fieldset className="walk-choices" aria-label={text.prompt}>
      {text.options.map((option, index) => <label key={index}>
        <input type="radio" name={key} checked={answer === String(index)} onChange={() => update(String(index))} />
        {option}
      </label>)}
    </fieldset>;
    if (task.response === "check") return <label className="walk-check">
      <input type="checkbox" checked={answer === "done"} onChange={event => update(event.target.checked ? "done" : "")} />
      {copy.walkDone}
    </label>;
    if (["lines", "grid", "both"].includes(task.response)) return <label className="walk-answer">{copy.walkAnswer}
      <textarea rows={2} maxLength={2400} value={answer} onChange={event => update(event.target.value)} />
    </label>;
    return null;
  }

  const closeLabel = preview ? ui.end : copy.endWalk;
  const centerLabel = preview ? ui.center : copy.followMe;
  return <dialog ref={dialog} className="guide-walk explore-no-print" aria-labelledby={titleId}
    onCancel={event => {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      closeWalk();
    }}>
    <header className="walk-header">
      <div>
        <small>{preview ? ui.title + " · " + ui.simulation : copy.walk}</small>
        <h2 id={titleId} dir="auto">{(guide.translations?.[language] ?? guide).title || copy.untitled}</h2>
      </div>
      {stopCount > 0 && <span className="walk-visits" role="status">
        {copy.walkVisits.replace("{count}", String(visited.size)).replace("{total}", String(stopCount))}
      </span>}
      <button type="button" aria-label={closeLabel} title={closeLabel} onClick={closeWalk}><X size={21} /></button>
    </header>
    {preview ? <WalkPreviewToolbar preview={preview} guide={guide} language={language} copy={copy} selected={selected}
      audio={autoAudio} toggleSound={toggleSound} onFix={acceptPosition} onSeek={seek}
      onPause={pauseTrack}
      onResume={() => {
        if (!autoAudio) return;
        if (resumeTrack.current && content?.audio) player.current?.play(content.audio);
        resumeTrack.current = false;
      }} /> : <div className="walk-toolbar">
      <select aria-label={copy.walkChoose} value={selected} onChange={event => chooseStop(event.target.value)}>
        <option value="" disabled>{copy.walkChoose}</option>
        {guide.stops.map((item, i) => <option key={item.id} value={item.id}>
          {visited.has(item.id) ? "✓ " : ""}{i + 1} · {(item.translations?.[language] ?? item).title || copy.stop}
        </option>)}
      </select>
      {shared && <ScanStopButton guide={guide} shared={shared} compact onStart={pauseTrack} onScan={id => {
        shared.visit(id);
        chooseStop(id);
        setSize("large");
      }} />}
      <button type="button" aria-pressed={tracking} title={tracking ? copy.hideLocation : copy.location}
        aria-label={tracking ? copy.hideLocation : copy.location} onClick={toggleLocation}>
        {tracking ? <MapPin size={18} /> : <MapPinOff size={18} />}GPS
      </button>
      {hasArrivalAudio && <button type="button" className="walk-sound" aria-label={copy.walkAudio} title={copy.walkAudio}
        aria-pressed={autoAudio} onClick={toggleSound}>
        {autoAudio ? <Volume2 size={20} /> : <VolumeX size={20} />}<span>{copy.walkAudio}</span>
      </button>}
    </div>}
    <div className="walk-viewport" ref={viewport}>
      <div className="walk-map">
        <GuideMap stops={guide.stops} {...waypoints.mapProps} showRouteLine={!!preview || guide.showRouteLine} walkingRoute={guide.walkingRoute}
          position={position} simulatedPositionLabel={preview ? ui.position : undefined} centerRequest={centerRequest} searchCenter={mapTarget} highlighted={selected}
          visited={visited} visitedLabel={copy.visited} following={following} onManualMove={() => setFollowing(false)} showAllRequest={showAllRequest}
          onStop={openPin} stopLabel={pinLabel} mapCopy={copy} label={copy.mapLabel} unavailable={copy.mapViewError} />
        <div className="walk-map-actions">
          {position && <button type="button" className="walk-center" title={centerLabel} aria-label={centerLabel}
            aria-pressed={following} onClick={() => {
              setFollowing(true);
              setCenterRequest(value => value + 1);
            }}><Crosshair size={19} aria-hidden /><span>{copy.followMe}</span></button>}
          <button type="button" className="walk-show-all" title={copy.showAllStops} aria-label={copy.showAllStops}
            onClick={() => {
              setFollowing(false);
              setShowAllRequest(value => value + 1);
              if (stop) setSize("small");
            }}><Scan size={19} aria-hidden /><span>{copy.showAllStops}</span></button>
        </div>
      </div>
      {waypoints.notice}
      <span role="status" className="sr-only">{stop && (copy.stop + " " + (stopIndex + 1) + " · " + (content.title || copy.stop))}</span>
      {gpsError && <p role="status" className="walk-status">{copy.locationError}</p>}
      {uncertain && !visited.has(uncertain.id) && <p role="status" className="walk-status">{copy.walkUncertain}</p>}
      <section className="walk-sheet" ref={sheet} data-size={stop ? size : "empty"} data-photos={hasPhotos}>
        {stop ? <button className="walk-handle" type="button" aria-controls={contentId} aria-expanded={size !== "small"}
          aria-label={(size === "large" ? copy.collapseStop : copy.expandStop) + " · " + (content.title || copy.stop)}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || !sheet.current) return;
            moved.current = false;
            drag.current = { id: event.pointerId, y: event.clientY, height: sheet.current.offsetHeight };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={moveSheet} onPointerUp={event => endDrag(event)}
          onPointerCancel={event => endDrag(event, true)} onLostPointerCapture={event => endDrag(event, true)}
          onKeyDown={event => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              if (event.key === "ArrowUp") setSize(size === "small" ? "medium" : "large");
              else setSize(size === "large" ? "medium" : "small");
            }
          }}
          onClick={event => {
            if (!moved.current || event.detail === 0) setSize(size === "small" ? "medium" : size === "medium" ? "large" : "small");
            moved.current = false;
          }}>
          <span className="walk-grip" aria-hidden="true" />
          <span className="explore-number">{stopIndex + 1}</span>
          <strong dir="auto">{content.title || copy.stop}</strong>
          {size === "large" ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
        </button> : <p className="walk-wait" role="status">{preview ? (started ? ui.outside : ui.ready)
          : tracking ? position ? copy.walkWaiting : copy.locating : copy.mapView}</p>}
        <div ref={body} className="walk-body" inert={!stop}>
          <ArrivalPlayer copy={copy} ref={player} source={content?.audio} compact={size === "small"} onPlay={() => {
            if (selected && selectedId.current === selected) arrivals.current.markPlaying(selected);
          }} />
          {stop && <div key={stop.id} id={contentId} className="walk-content" lang={localized ? language : guide.language} dir="auto">
            <GuideStopContent stop={stop} number={stopIndex + 1} language={language} originalLanguage={guide.language}
              copy={copy} walk={answerTask} />
            {answers.size > 0 && <small className="walk-answer-note">{copy.localAnswers}</small>}
          </div>}
        </div>
      </section>
    </div>
  </dialog>;
}
