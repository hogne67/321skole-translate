"use client";

import type { ReactNode, Ref } from "react";
import { orderedStopImages, type GuideStop } from "@/lib/explore/guide";
import { tourLanguageName } from "@/lib/explore/languageNames";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, ExploreImage, type ExploreAudioControls } from "./ExploreStopMedia";
import { completeTask, localizedTask, stopTasks, taskLabel, type StopTask } from "@/lib/explore/tasks";
import { taskCopy } from "./taskCopy";
import { GuideStopImages } from "./GuideStopImages";
import "./stopTasks.css";

type ContentProps = {
  stop: GuideStop;
  number: number;
  language: string;
  originalLanguage: string;
  copy: ExploreCopy;
  audioRef?: Ref<ExploreAudioControls>;
  onPlay?: () => void;
  imageOpening?: number;
};

export function GuideStopCard({ cardRef, ...props }: ContentProps & { cardRef?: Ref<HTMLLIElement> }) {
  const { stop, language, number, originalLanguage, copy } = props;
  const localized = stop.translations?.[language];
  return <li className="explore-stop-card" tabIndex={-1} ref={cardRef}>
    <span className="explore-number" aria-hidden="true">{number}</span>
    <div className="min-w-0" lang={localized ? language : originalLanguage} dir="auto">
      <h3>{(localized ?? stop).title.trim() || copy.stop}</h3>
      <GuideStopContent {...props} />
    </div>
  </li>;
}

export function GuideStopContent({ stop, number, language, originalLanguage, copy, audioRef, onPlay, imageOpening, walk }: ContentProps & {
  walk?: (task: StopTask, text: ReturnType<typeof localizedTask>) => ReactNode;
}) {
  const localized = stop.translations?.[language];
  const content = localized ?? stop;
  const images = orderedStopImages(stop, content.imageAlt);
  const firstImage = images[0];

  return <>
      {language !== originalLanguage && !localized && <p className="explore-eyebrow">
        {copy.originalPost} · <span className="tour-language-name">{tourLanguageName(originalLanguage)}</span>
      </p>}
      {images.length > 1
        ? <GuideStopImages key={imageOpening} images={images} copy={copy} />
        : firstImage && <ExploreImage source={firstImage.source} alt={firstImage.alt} />}
      {!walk && content.audio && <ExploreAudio key={language} source={content.audio} copy={copy} onPlay={onPlay} ref={audioRef} />}
      {content.generatedAudio && <p className="explore-eyebrow">{copy.generatedVoice}</p>}
      {content.text && <p className="whitespace-pre-wrap">{content.text}</p>}
      {stopTasks(stop).map((task, index) => {
        const text = localizedTask(task, language, originalLanguage);
        if (!completeTask(text)) return null;
        const ui = taskCopy(text.language);
        const correct = task.correct === undefined ? "" : text.options[task.correct];
        return <section className="explore-clue" key={task.id + language} lang={text.language} dir="auto">
          <h4>{taskLabel(number, index)} · {ui.kinds[task.kind]}</h4>
          <p className="whitespace-pre-wrap">{text.prompt}</p>
          {walk ? walk(task, text) : text.options.length > 0 && <ol className="guide-task-options">
            {text.options.map((option, i) => <li key={i}>{option}</li>)}
          </ol>}
          {text.hint && <details><summary>{ui.hint}</summary><p>{text.hint}</p></details>}
          {(text.solution || correct) && <details><summary>{copy.showAnswer}</summary>
            {correct && <p>{correct}</p>}{text.solution && <p>{text.solution}</p>}
          </details>}
        </section>;
      })}
  </>;
}
