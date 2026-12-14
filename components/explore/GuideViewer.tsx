"use client";

import { useState } from "react";
import type { Guide } from "@/lib/explore/guide";
import { guideLanguage } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, ExploreImage } from "./ExploreStopMedia";

export default function GuideViewer({ guide, copy }: { guide: Guide; copy: ExploreCopy }) {
  const [selected, setSelected] = useState(guide.language);
  const variants = Object.keys(guide.translations ?? {});
  const translation = guide.translations?.[selected];
  const language = translation ? selected : guide.language;
  const heading = translation ?? guide;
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
      <ol className="explore-guide-stops">
        {guide.stops.map((stop, index) => {
          const localized = stop.translations?.[language];
          const content = localized ?? stop;
          return (
            <li key={stop.id} className="explore-stop-card">
              <span className="explore-number" aria-hidden="true">{index + 1}</span>
              <div className="min-w-0" lang={localized ? language : guide.language} dir="auto">
                <h3>{content.title.trim() || copy.stop}</h3>
                {translation && !localized && <p className="explore-eyebrow">{copy.originalPost} · {guideLanguage(guide.language)?.label ?? guide.language}</p>}
                {stop.image && <ExploreImage source={stop.image} alt={content.imageAlt} />}
                {content.audio && <ExploreAudio key={language} source={content.audio} copy={copy} />}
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
