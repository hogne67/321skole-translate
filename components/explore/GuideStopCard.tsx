"use client";

import type { Ref } from "react";
import { orderedStopImages, type GuideStop } from "@/lib/explore/guide";
import { guideLanguage } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";
import { ExploreAudio, ExploreImage, type ExploreAudioControls } from "./ExploreStopMedia";
import { GuideStopImages } from "./GuideStopImages";

export function GuideStopCard({ stop, number, language, originalLanguage, copy, cardRef, audioRef, onPlay, imageOpening }: {
  stop: GuideStop;
  number: number;
  language: string;
  originalLanguage: string;
  copy: ExploreCopy;
  cardRef?: Ref<HTMLLIElement>;
  audioRef?: Ref<ExploreAudioControls>;
  onPlay?: () => void;
  imageOpening?: number;
}) {
  const localized = stop.translations?.[language];
  const content = localized ?? stop;
  const images = orderedStopImages(stop, content.imageAlt);
  const firstImage = images[0];

  return <li className="explore-stop-card" tabIndex={-1} ref={cardRef}>
    <span className="explore-number" aria-hidden="true">{number}</span>
    <div className="min-w-0" lang={localized ? language : originalLanguage} dir="auto">
      <h3>{content.title.trim() || copy.stop}</h3>
      {language !== originalLanguage && !localized && <p className="explore-eyebrow">
        {copy.originalPost} · {guideLanguage(originalLanguage)?.label ?? originalLanguage}
      </p>}
      {images.length > 1
        ? <GuideStopImages key={imageOpening} images={images} copy={copy} />
        : firstImage && <ExploreImage source={firstImage.source} alt={firstImage.alt} />}
      {content.audio && <ExploreAudio key={language} source={content.audio} copy={copy} onPlay={onPlay} ref={audioRef} />}
      {content.generatedAudio && <p className="explore-eyebrow">{copy.generatedVoice}</p>}
      {content.text && <p className="whitespace-pre-wrap">{content.text}</p>}
      {content.clue && <div className="explore-clue">
        <h4>{copy.clue}</h4>
        <p>{content.clue}</p>
        {content.answer && <details><summary>{copy.showAnswer}</summary><p>{content.answer}</p></details>}
      </div>}
    </div>
  </li>;
}
