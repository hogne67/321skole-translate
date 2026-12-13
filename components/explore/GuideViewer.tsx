import { type Guide } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, ExploreImage } from "./ExploreStopMedia";

export default function GuideViewer({ guide, copy }: { guide: Guide; copy: ExploreCopy }) {
  return (
    <article className="explore-guide" lang={guide.language}>
      <header>
        <p className="explore-eyebrow">321explore · {guide.level}</p>
        <h2>{guide.title.trim() || copy.untitled}</h2>
        {guide.description && <p>{guide.description}</p>}
      </header>
      <ol className="explore-guide-stops">
        {guide.stops.map((stop, index) => (
          <li key={stop.id} className="explore-stop-card">
            <span className="explore-number" aria-hidden="true">{index + 1}</span>
            <div className="min-w-0">
              <h3>{stop.title.trim() || copy.stop}</h3>
              {stop.image && <ExploreImage source={stop.image} alt={stop.imageAlt} />}
              {stop.audio && <ExploreAudio source={stop.audio} copy={copy} />}
              {stop.text && <p className="whitespace-pre-wrap">{stop.text}</p>}
              {stop.clue && (
                <div className="explore-clue">
                  <h4>{copy.clue}</h4>
                  <p>{stop.clue}</p>
                  {stop.answer && <details><summary>{copy.answer}</summary><p>{stop.answer}</p></details>}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
