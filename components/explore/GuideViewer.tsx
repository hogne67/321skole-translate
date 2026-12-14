"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { checkedPoint, type Guide, type GuideStop } from "@/lib/explore/guide";
import { nearestEnteredStop, type GuidePosition } from "@/lib/explore/arrival";
import { guideLanguage } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, ExploreImage, type ExploreAudioControls } from "./ExploreStopMedia";
import { ArrivalPlayer, type ArrivalControls } from "./ArrivalPlayer";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

export default function GuideViewer({ guide, copy }: { guide: Guide; copy: ExploreCopy }) {
  const [selected, setSelected] = useState(guide.language);
  const [mapOpen, setMapOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const [position, setPosition] = useState<GuidePosition | null>(null);
  const [centerRequest, setCenterRequest] = useState(0);
  const [locationError, setLocationError] = useState(false);
  const [mapStop, setMapStop] = useState<GuideStop | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const arrivalPlayer = useRef<ArrivalControls>(null);
  const attempted = useRef(new Set<string>());
  const cards = useRef(new Map<string, HTMLLIElement>());
  const players = useRef(new Map<string, ExploreAudioControls>());
  const variants = Object.keys(guide.translations ?? {});
  const translation = guide.translations?.[selected];
  const language = translation ? selected : guide.language;
  const heading = translation ?? guide;
  const showMap = guide.stops.some(stop => stop.point);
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

  const readPosition = useEffectEvent(({ coords }: GeolocationPosition) => {
    const point = checkedPoint(coords.latitude, coords.longitude);
    if (!point) return;
    const next = { ...point, accuracy: coords.accuracy };
    setPosition(next);
    setLocationError(false);
    if (automatic) playArrival(next);
  });

  useEffect(() => {
    if (!tracking) return;
    let active = true;
    const watcher = navigator.geolocation.watchPosition(fix => {
      if (active) readPosition(fix);
    }, error => {
      if (!active) return;
      setLocationError(true);
      setPosition(null);
      if (error.code === 1) {
        setTracking(false);
        setAutomatic(false);
      }
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 });
    return () => {
      active = false;
      navigator.geolocation.clearWatch(watcher);
    };
  }, [tracking]);

  function startLocation() {
    setLocationError(!navigator.geolocation);
    if (!navigator.geolocation) return false;
    setTracking(true);
    return true;
  }

  function stopLocation() {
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

  const openStop = useCallback((id: string) => {
    const stop = guide.stops.find(item => item.id === id);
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
    cards.current.get(id)?.focus({ preventScroll: true });
    cards.current.get(id)?.scrollIntoView({ block: "nearest" });
  }, [fullscreen, guide.stops, pauseOtherStops, playOnMap]);

  const stopLabel = useCallback((stop: GuideStop, number: number) => {
    const content = stop.translations?.[language] ?? stop;
    const label = content.audio ? copy.mapPlayStop : copy.mapOpenStop;
    return label.replace("{number}", String(number)).replace("{title}", () => content.title.trim() || copy.stop);
  }, [copy, language]);

  return (
    <article className="explore-guide">
      {variants.length > 0 && (
        <label className="explore-view-language explore-no-print">{copy.guideLanguage}
          <select value={language} onChange={event => {
            arrivalPlayer.current?.reset();
            setMapStop(null);
            setSelected(event.target.value);
          }}>
            {[guide.language, ...variants].map(code => <option key={code} value={code}>{guideLanguage(code)?.label ?? code}</option>)}
          </select>
        </label>
      )}
      <header lang={language} dir="auto">
        <p className="explore-eyebrow">321explore · {guide.level}</p>
        <h2>{heading.title.trim() || copy.untitled}</h2>
        {heading.description && <p>{heading.description}</p>}
      </header>
      {showMap && <div className="explore-view-map explore-no-print" ref={panel}>
        <div className="explore-actions">
          {!fullscreen && <button type="button" aria-expanded={mapOpen} onClick={() => {
            if (mapOpen) {
              stopLocation();
              setMapStop(null);
            }
            setMapOpen(!mapOpen);
          }}>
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
          <GuideMap stops={guide.stops} position={position} centerRequest={centerRequest} highlighted={entered?.id} onStop={openStop} stopLabel={stopLabel}
            fullscreenPanel={panel} onFullscreen={setFullscreen} mapCopy={copy}
            label={copy.mapLabel} idle={copy.mapView} unavailable={copy.mapViewError} />
          {entered ? <p role="status">{copy.arrival.replace("{title}", () => (entered.translations?.[language] ?? entered).title.trim() || copy.stop)}</p>
            : locationError ? <p role="status">{copy.locationError}</p>
            : tracking && !position ? <p role="status">{copy.locating}</p>
            : uncertain && automatic ? <p role="status">{copy.locationUncertain}</p> : null}
          <div hidden={!mapStop}>
            {mapStop && <strong>{(mapStop.translations?.[language] ?? mapStop).title.trim() || copy.stop}</strong>}
            <ArrivalPlayer copy={copy} ref={arrivalPlayer} onPlay={() => pauseOtherStops("")} />
          </div>
        </>}
      </div>}
      <ol className="explore-guide-stops">
        {guide.stops.map((stop, index) => {
          const localized = stop.translations?.[language];
          const content = localized ?? stop;
          return (
            <li key={stop.id} className="explore-stop-card" tabIndex={-1} ref={node => {
              if (node) cards.current.set(stop.id, node);
              else cards.current.delete(stop.id);
            }}>
              <span className="explore-number" aria-hidden="true">{index + 1}</span>
              <div className="min-w-0" lang={localized ? language : guide.language} dir="auto">
                <h3>{content.title.trim() || copy.stop}</h3>
                {translation && !localized && <p className="explore-eyebrow">{copy.originalPost} · {guideLanguage(guide.language)?.label ?? guide.language}</p>}
                {stop.image && <ExploreImage source={stop.image} alt={content.imageAlt} />}
                {content.audio && <ExploreAudio key={language} source={content.audio} copy={copy}
                  onPlay={() => {
                    arrivalPlayer.current?.pause();
                    pauseOtherStops(stop.id);
                  }} ref={player => {
                    if (player) players.current.set(stop.id, player);
                    else players.current.delete(stop.id);
                  }} />}
                {content.generatedAudio && <p className="explore-eyebrow">{copy.generatedVoice}</p>}
                {content.text && <p className="whitespace-pre-wrap">{content.text}</p>}
                {content.clue && (
                  <div className="explore-clue">
                    <h4>{copy.clue}</h4>
                    <p>{content.clue}</p>
                    {content.answer && <details><summary>{copy.answer}</summary><p>{content.answer}</p></details>}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
}
