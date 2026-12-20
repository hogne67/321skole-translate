"use client";

import type { Ref } from "react";
import { orderedStopImages, type GuideStop } from "@/lib/explore/guide";
import { answerKey } from "@/lib/explore/guideAnswers";
import { tourLanguageName } from "@/lib/explore/languageNames";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, type ExploreAudioControls } from "./ExploreStopMedia";
import { completeTask, localizedTask, stopTasks, taskLabel } from "@/lib/explore/tasks";
import { GuideAnswerStatus, GuideTaskAnswer, useGuideAnswers } from "./GuideAnswers";
import { ClueFeedback } from "./GuideAnswerBook";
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
  walk?: boolean;
}) {
  const localized = stop.translations?.[language];
  const content = localized ?? stop;
  const images = orderedStopImages(stop, content.imageAlt);
  const session = useGuideAnswers();
  const clue = session?.progress?.clues.get(stop.id);

  return <>
      {language !== originalLanguage && !localized && <p className="explore-eyebrow">
        {copy.originalPost} · <span className="tour-language-name">{tourLanguageName(originalLanguage)}</span>
      </p>}
      {images.length > 0 && <GuideStopImages key={imageOpening} images={images} copy={copy} />}
      {!walk && content.audio && <ExploreAudio key={language} source={content.audio} copy={copy} onPlay={onPlay} ref={audioRef} />}
      {content.generatedAudio && <p className="explore-eyebrow">{copy.generatedVoice}</p>}
      {content.text && <p className="whitespace-pre-wrap">{content.text}</p>}
      {stopTasks(stop).map((task, index) => {
        const text = localizedTask(task, language, originalLanguage);
        if (!completeTask(text)) return null;
        const ui = taskCopy(text.language);
        const correct = task.correct === undefined ? "" : text.options[task.correct];
        const reward = clue?.taskId === task.id ? clue : null;
        return <section className="explore-clue" key={task.id + language} lang={text.language} dir="auto">
          <h4>{taskLabel(number, index)} · {ui.kinds[task.kind]}</h4>
          <p className="whitespace-pre-wrap">{text.prompt}</p>
          <GuideTaskAnswer stopId={stop.id} task={task} text={text} copy={copy} />
          {reward && <ClueFeedback clue={reward} triedChoice={task.kind === "choice" && !!session?.answers.has(answerKey(stop.id, task.id))} />}
          {text.hint && <details><summary>{ui.hint}</summary><p>{text.hint}</p></details>}
          {(text.solution || correct) && (!reward || reward.symbol) && <details><summary>{copy.showAnswer}</summary>
            {correct && <p>{correct}</p>}{text.solution && <p>{text.solution}</p>}
          </details>}
        </section>;
      })}
      <GuideAnswerStatus stop={stop} language={language} original={originalLanguage} copy={copy} />
  </>;
}
