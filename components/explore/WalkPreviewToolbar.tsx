"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { GuidePosition } from "@/lib/explore/arrival";
import type { Guide } from "@/lib/explore/guide";
import { previewPoint, previewPositions, type WalkPreviewPath } from "@/lib/explore/walkPreviewPath";
import { walkingDistanceText } from "@/lib/explore/walkingRoute";
import type { ExploreCopy } from "./copy";
import { walkPreviewCopy } from "./walkPreviewCopy";

export type WalkPreview = { path: WalkPreviewPath; pace: number };
type Phase = "ready" | "running" | "paused" | "finished";

export function WalkPreviewToolbar({ preview, guide, language, copy, selected, audio, toggleSound,
  onFix, onPause, onResume, onSeek }: {
  preview: WalkPreview; guide: Guide; language: string; copy: ExploreCopy; selected: string;
  audio: boolean; toggleSound: () => void;
  onFix: (position: GuidePosition) => void; onPause: () => void; onResume: () => void;
  onSeek: (position: GuidePosition, restart: boolean) => void;
}) {
  const locale = useLocale();
  const ui = walkPreviewCopy(locale);
  const { path, pace } = preview;
  const [speed, setSpeed] = useState(10);
  const [phase, setPhase] = useState<Phase>("ready");
  const [distance, setDistance] = useState(0);
  const cursor = useRef(0);
  const running = phase === "running";
  const finished = phase === "finished";
  const label = running ? ui.pause : finished ? ui.restart : phase === "paused" ? ui.resume : ui.start;

  function pause() {
    onPause();
    setPhase("paused");
  }

  // Work in metres. A busy frame must not jump across narrow arrival zones.
  const tick = useEffectEvent((elapsed: number) => {
    if (!running) return;
    const from = cursor.current;
    const to = Math.min(path.meters, from + Math.min(elapsed, 250) * pace * speed / 3600);
    for (const point of previewPositions(path, from, to)) onFix(point);
    cursor.current = to;
    setDistance(to);
    if (to >= path.meters) setPhase("finished");
  });
  const hide = useEffectEvent(() => {
    if (document.hidden && running) pause();
  });
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      tick(now - last);
      last = now;
    }, 80);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [running]);

  function seek(meters: number, restart = false) {
    cursor.current = meters;
    setDistance(meters);
    onSeek(previewPoint(path, meters), restart);
    setPhase(restart || running && meters < path.meters ? "running" : meters >= path.meters ? "finished" : "paused");
  }

  function play() {
    if (running) pause();
    else if (finished || phase === "ready") seek(0, true);
    else {
      onResume();
      setPhase("running");
    }
  }

  const selectedIndex = path.stops.findIndex(stop => stop.id === selected);
  const next = path.stops.findIndex((stop, i) => stop.meters > distance && i !== selectedIndex);
  const previous = path.stops.findLastIndex((stop, i) => stop.meters < distance && i !== selectedIndex);
  const progress = (distance ? walkingDistanceText(distance, locale) : "0 m") + " / " + walkingDistanceText(path.meters, locale);

  return <div className="walk-preview-controls">
    <div className="walk-toolbar">
      <button type="button" className="walk-preview-play" onClick={play}>
        {running ? <Pause size={16} /> : finished ? <RotateCcw size={16} /> : <Play size={16} />}{label}
      </button>
      <select className="walk-speed" aria-label={ui.speed} value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        {[1, 5, 10, 25, 50].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
      </select>
      <div className="walk-skip">
        <button type="button" aria-label={ui.previous} title={ui.previous} disabled={previous < 0}
          onClick={() => seek(path.stops[previous].meters)}><SkipBack size={17} /></button>
        <select aria-label={ui.jump} value={selected} onChange={event => {
          const stop = path.stops.find(item => item.id === event.target.value);
          if (stop) seek(stop.meters);
        }}>
          <option value="" disabled>{ui.jump}</option>
          {guide.stops.map((item, i) => <option key={item.id} value={item.id}>
            {i + 1} · {(item.translations?.[language] ?? item).title || copy.stop}
          </option>)}
        </select>
        <button type="button" aria-label={ui.next} title={ui.next} disabled={next < 0}
          onClick={() => seek(path.stops[next].meters)}><SkipForward size={17} /></button>
      </div>
      <button type="button" className="walk-preview-sound" title={copy.walkAudio} aria-label={copy.walkAudio}
        aria-pressed={audio} onClick={toggleSound}>{audio ? <Volume2 size={17} /> : <VolumeX size={17} />}<span>{copy.walkAudio}</span></button>
    </div>
    <div className="walk-preview-progress">
      <span>{finished ? ui.finished : phase === "paused" ? ui.paused : path.walking ? copy.walkingLine : copy.directLine}</span>
      <progress max={path.meters} value={distance} aria-label={ui.progress} aria-valuetext={progress} />
      <span>{progress}</span>
    </div>
  </div>;
}
