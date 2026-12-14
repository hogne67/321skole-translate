"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import type { Guide, GuideStop, Point } from "@/lib/explore/guide";
import { guideLanguage } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, ExploreImage, type ExploreAudioControls } from "./ExploreStopMedia";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

export default function GuideViewer({ guide, copy, onLocate, position }: {
  guide: Guide; copy: ExploreCopy; onLocate?: () => void; position?: Point | null;
}) {
  const [selected, setSelected] = useState(guide.language);
  const [mapOpen, setMapOpen] = useState(false);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const players = useRef(new Map<string, ExploreAudioControls>());
  const variants = Object.keys(guide.translations ?? {});
  const translation = guide.translations?.[selected];
  const language = translation ? selected : guide.language;
  const heading = translation ?? guide;
  const showMap = Boolean(onLocate) || guide.stops.some(stop => stop.point);

  const pauseOtherStops = useCallback((id: string) => {
    for (const [stopId, player] of players.current) {
      if (stopId !== id) player.pause();
    }
  }, []);

  const openStop = useCallback((id: string) => {
    pauseOtherStops(id);
    players.current.get(id)?.play();
    cards.current.get(id)?.focus({ preventScroll: true });
    cards.current.get(id)?.scrollIntoView({ block: "nearest" });
  }, [pauseOtherStops]);

  const stopLabel = useCallback((stop: GuideStop, number: number) => {
    const content = stop.translations?.[language] ?? stop;
    const label = content.audio ? copy.mapPlayStop : copy.mapOpenStop;
    return label.replace("{number}", String(number)).replace("{title}", () => content.title.trim() || copy.stop);
  }, [copy, language]);

  return (
    <article className="explore-guide">
      {variants.length > 0 && (
        <label className="explore-view-language explore-no-print">{copy.guideLanguage}
          <select value={language} onChange={event => setSelected(event.target.value)}>
            {[guide.language, ...variants].map(code => <option key={code} value={code}>{guideLanguage(code)?.label ?? code}</option>)}
          </select>
        </label>
      )}
      <header lang={language} dir="auto">
        <p className="explore-eyebrow">321explore · {guide.level}</p>
        <h2>{heading.title.trim() || copy.untitled}</h2>
        {heading.description && <p>{heading.description}</p>}
      </header>
      {showMap && <div className="explore-view-map explore-no-print">
        <div className="explore-actions">
          <button type="button" aria-expanded={mapOpen} onClick={() => setMapOpen(open => !open)}>
            {mapOpen ? copy.hideMap : copy.showMap}
          </button>
          {mapOpen && onLocate && <button type="button" onClick={onLocate}>{copy.location}</button>}
        </div>
        {mapOpen && <GuideMap stops={guide.stops} position={position} onStop={openStop} stopLabel={stopLabel}
          label={copy.mapLabel} idle={copy.mapView} unavailable={copy.mapViewError} />}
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
                  onPlay={() => pauseOtherStops(stop.id)} ref={player => {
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
