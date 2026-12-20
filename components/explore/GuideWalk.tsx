"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { ChevronDown, ChevronUp, LocateFixed, Crosshair, Volume2, X } from "lucide-react";
import { useLocale } from "next-intl";
import { previewPoint } from "@/lib/explore/walkPreviewPath";
import { WalkPreviewToolbar, type WalkPreview } from "./WalkPreviewToolbar";
import { walkPreviewCopy } from "./walkPreviewCopy";
import type { Guide, GuideStop, Point } from "@/lib/explore/guide";
import { nearestEnteredStop, type GuidePosition } from "@/lib/explore/arrival";
import type { StopTask, TaskText } from "@/lib/explore/tasks";
import type { ExploreCopy } from "./copy";
import { GuideStopContent } from "./GuideStopCard";
import { ArrivalPlayer, type ArrivalControls } from "./ArrivalPlayer";
import { useGuidePositionWatch } from "./useGuidePositionWatch";
import { useWaypointNotice } from "./WaypointNotice";
import "./guideWalk.css";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });
type SheetSize = "small" | "medium" | "large";

export function GuideWalk({ guide, language, copy, onClose, preview }: {
  guide: Guide; language: string; copy: ExploreCopy; onClose: () => void; preview?: WalkPreview;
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
  const [autoAudio, setAutoAudio] = useState(!!preview);
  const [position, setPosition] = useState<GuidePosition | null>(() => preview ? previewPoint(preview.path, 0) : null);
  const [started, setStarted] = useState(false);
  const resumeTrack = useRef(false);
  const [mapTarget, setMapTarget] = useState<{ point: Point; zoom: number } | null>(null);
  const [centerRequest, setCenterRequest] = useState(0);
  const [gpsError, setGpsError] = useState(false);
  const [selected, setSelected] = useState("");
  const selectedId = useRef("");
  const lastZone = useRef("");
  const played = useRef(new Set<string>());
  const [size, setSize] = useState<SheetSize>("medium");
  const [answers, setAnswers] = useState(new Map<string, string>());
  const drag = useRef<{ y: number; height: number; id: number } | null>(null);
  const moved = useRef(false);
  const stopIndex = guide.stops.findIndex(item => item.id === selected);
  const stop = guide.stops[stopIndex];
  const localized = stop?.translations?.[language];
  const content = localized ?? stop;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const activate = useCallback((item: GuideStop, arrival: boolean) => {
    if (selectedId.current !== item.id) {
      resumeTrack.current = false;
      player.current?.reset();
      selectedId.current = item.id;
      setSelected(item.id);
    }
    setSize("medium");
    body.current?.scrollTo(0, 0);
    const audio = (item.translations?.[language] ?? item).audio;
    if (arrival && autoAudio && audio && !played.current.has(item.id)) {
      played.current.add(item.id);
      player.current?.play(audio);
    }
  }, [autoAudio, language]);

  function acceptPosition(next: GuidePosition) {
    setPosition(next);
    waypoints.accept(next);
    setGpsError(false);
    const entered = nearestEnteredStop(guide.stops, next);
    if (entered) {
      if (entered.id !== lastZone.current) {
        activate(entered, true);
        setCenterRequest(value => value + 1);
      }
      lastZone.current = entered.id;
    } else if (!nearestEnteredStop(guide.stops, { ...next, accuracy: 0 })) {
      lastZone.current = "";
    }
  }

  useGuidePositionWatch(!preview && tracking, acceptPosition, denied => {
    waypoints.reset();
    setGpsError(true);
    setPosition(null);
    if (denied) setTracking(false);
  });

  function seek(next: GuidePosition, restart: boolean) {
    waypoints.reset();
    player.current?.reset();
    if (autoAudio) player.current?.enable();
    resumeTrack.current = false;
    played.current.clear();
    lastZone.current = "";
    selectedId.current = "";
    setSelected("");
    setStarted(true);
    if (restart) setAnswers(new Map());
    setCenterRequest(value => value + 1);
    acceptPosition(next);
  }

  function closeWalk() {
    player.current?.reset();
    onClose();
  }

  const openPin = useCallback((id: string) => {
    const item = guide.stops.find(candidate => candidate.id === id);
    if (item) activate(item, false);
  }, [activate, guide.stops]);

  const pinLabel = useCallback((item: GuideStop, number: number) => copy.mapOpenStop
    .replace("{number}", String(number))
    .replace("{title}", () => (item.translations?.[language] ?? item).title || copy.stop), [copy, language]);

  function toggleLocation() {
    waypoints.reset();
    lastZone.current = "";
    setGpsError(false);
    setPosition(null);
    setTracking(!tracking);
  }

  function toggleSound() {
    resumeTrack.current = false;
    if (autoAudio) player.current?.pause();
    else {
      player.current?.enable();
      if (selected && lastZone.current === selected && content?.audio) {
        played.current.add(selected);
        player.current?.play(content.audio);
      }
    }
    setAutoAudio(!autoAudio);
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
      setSize(ratio > .60 ? "large" : ratio < .24 ? "small" : "medium");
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
  const centerLabel = preview ? ui.center : copy.centerLocation;
  return <dialog ref={dialog} className="guide-walk explore-no-print" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); closeWalk(); }}>
    <header className="walk-header">
      <div><small>{preview ? ui.title + " · " + ui.simulation : copy.walk}</small><h2 id={titleId} dir="auto">{(guide.translations?.[language] ?? guide).title || copy.untitled}</h2></div>
      <button type="button" aria-label={closeLabel} title={closeLabel} onClick={closeWalk}><X size={21} /></button>
    </header>
    {preview ? <WalkPreviewToolbar preview={preview} guide={guide} language={language} copy={copy} selected={selected}
      audio={autoAudio} toggleSound={toggleSound} onFix={acceptPosition} onSeek={seek}
      onPause={() => { resumeTrack.current = player.current?.pause() ?? false; }}
      onResume={() => {
        if (resumeTrack.current && content?.audio) player.current?.play(content.audio);
        resumeTrack.current = false;
      }} /> : <div className="walk-toolbar">
      <select aria-label={copy.walkChoose} value={selected} onChange={event => {
        const item = guide.stops.find(candidate => candidate.id === event.target.value);
        if (!item) return;
        activate(item, false);
        if (item.point) setMapTarget({ point: item.point, zoom: 16 });
      }}>
        <option value="" disabled>{copy.walkChoose}</option>
        {guide.stops.map((item, i) => <option key={item.id} value={item.id}>{i + 1} · {(item.translations?.[language] ?? item).title || copy.stop}</option>)}
      </select>
      <button type="button" aria-pressed={tracking} title={tracking ? copy.hideLocation : copy.location}
        aria-label={tracking ? copy.hideLocation : copy.location} onClick={toggleLocation}><LocateFixed size={20} /></button>
      <button type="button" aria-pressed={autoAudio} onClick={toggleSound}><Volume2 size={17} />{copy.walkAudio}</button>
    </div>}
    <div className="walk-viewport" ref={viewport}>
      <div className="walk-map">
        <GuideMap stops={guide.stops} {...waypoints.mapProps} showRouteLine={!!preview || guide.showRouteLine} walkingRoute={guide.walkingRoute}
          position={position} simulatedPositionLabel={preview ? ui.position : undefined} centerRequest={centerRequest} searchCenter={mapTarget} highlighted={selected}
          onStop={openPin} stopLabel={pinLabel} mapCopy={copy} label={copy.mapLabel} unavailable={copy.mapViewError} />
        {position && <button type="button" className="walk-center" title={centerLabel} aria-label={centerLabel}
          onClick={() => setCenterRequest(value => value + 1)}><Crosshair size={20} aria-hidden /></button>}
      </div>
      {waypoints.notice}
      <span role="status" className="sr-only">{stop && (copy.stop + " " + (stopIndex + 1) + " · " + (content.title || copy.stop))}</span>
      {gpsError && <p role="status" className="walk-status">{copy.locationError}</p>}
      <section className="walk-sheet" ref={sheet} data-size={stop ? size : "empty"}>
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
          onClick={event => {
            if (!moved.current || event.detail === 0) setSize(size === "large" ? "small" : "large");
            moved.current = false;
          }}>
          <span className="walk-grip" aria-hidden="true" />
          <span className="explore-number">{stopIndex + 1}</span>
          <strong dir="auto">{content.title || copy.stop}</strong>
          {size === "large" ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
        </button> : <p className="walk-wait" role="status">{preview ? (started ? ui.outside : ui.ready)
          : tracking ? position ? copy.walkWaiting : copy.locating : copy.mapView}</p>}
        <div ref={body} className="walk-body" id={contentId} inert={!stop || size === "small"}>
          <ArrivalPlayer copy={copy} ref={player} source={content?.audio} />
          {stop && <div key={stop.id} className="walk-content" lang={localized ? language : guide.language} dir="auto">
            <GuideStopContent stop={stop} number={stopIndex + 1} language={language} originalLanguage={guide.language}
              copy={copy} walk={answerTask} />
            {answers.size > 0 && <small className="walk-answer-note">{copy.localAnswers}</small>}
          </div>}
        </div>
      </section>
    </div>
  </dialog>;
}
