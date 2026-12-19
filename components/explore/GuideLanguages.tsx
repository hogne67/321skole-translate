"use client";

import { useId, type Dispatch, type ReactNode, type SetStateAction } from "react";
import ManuscriptField from "./ManuscriptField";
import type { Guide, GuideStop } from "@/lib/explore/guide";
import { EMPTY_POST_TRANSLATION, guideLanguage, POST_FIELDS, updatePostTranslation, type LocalizedPost } from "@/lib/explore/localization";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { hasText, missingGuideHeading, missingPostText } from "@/lib/explore/translation";
import { pendingNarrations } from "@/lib/explore/narration";
import { useGuideLanguageJobs, type TranslationTask, type SpeechTask } from "./useGuideLanguageJobs";
import type { ExploreCopy } from "./copy";

export default function GuideLanguages({
  guide, stop, target, scope, copy, mediaBusy, onChange, onBusy, languages = [],
  onSelect, onOpenLanguages, renderAudio, children,
}: {
  guide: Guide; stop: GuideStop; target: string; scope: "cover" | "script" | "translations"; copy: ExploreCopy; mediaBusy: boolean;
  onChange: Dispatch<SetStateAction<Guide>>; onBusy: (busy: boolean) => void;
  languages?: string[];
  onSelect?: (language: string) => void;
  onOpenLanguages?: () => void;
  renderAudio?: (language: string, generate: () => void, available: boolean) => ReactNode;
  children?: ReactNode;
}) {
  const jobs = useGuideLanguageJobs(guide, copy, onChange, onBusy);
  const { translate, generateAudio, status } = jobs;
  const languagesLabel = useId();
  const cover = scope === "cover";
  const heading = guide.translations?.[target];
  const storedVariant = stop.translations?.[target];
  const variant = storedVariant ?? EMPTY_POST_TRANSLATION;
  const translatedLanguage = target !== guide.language;
  const batches = languages.flatMap((language): TranslationTask[] => {
    if (!guideLanguage(language) || language === guide.language) return [];
    if (cover) {
      const heading = missingGuideHeading(guide, language);
      return hasText(heading) ? [{ language, heading, stops: [] }] : [];
    }
    const text = missingPostText(stop, language);
    return hasText(text) ? [{ language, heading: { title: "", description: "" }, stops: [{ id: stop.id, text }] }] : [];
  });
  const speechTasks = (language: string): SpeechTask[] => !cover && guideLanguage(language)
    ? pendingNarrations(guide, language).filter(job => job.stopId === stop.id).map(job => ({ ...job, language }))
    : [];
  const selectedBatch = batches.find(batch => batch.language === target);
  const selectedJobs = speechTasks(target);
  const allJobs = cover ? [] : languages.flatMap(speechTasks);
  const hasNewWork = (status === copy.coverTranslated && batches.length) || (status === copy.guideNarrated && allJobs.length);
  const feedback = jobs.feedback(Boolean(hasNewWork) || (cover && !languages.length), cover && !languages.length);

  function writeVariant(patch: Partial<LocalizedPost>) {
    onChange(current => updatePostTranslation(current, stop.id, target, patch));
  }

  function removeVariant() {
    jobs.reset();
    onChange(current => {
      const stops = current.stops.map(item => {
        if (item.id !== stop.id) return item;
        const translations = { ...item.translations };
        delete translations[target];
        return { ...item, translations };
      });
      const translations = { ...current.translations };
      if (!stops.some(item => item.translations?.[target] || item.tasks?.some(task => task.translations?.[target])) && (!heading || !hasText(heading))) delete translations[target];
      return { ...current, stops, translations };
    });
  }

  if (cover) return <div className="explore-cover-translations">
    {languages.length > 0 && <>
      <div className="explore-actions">
        <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !batches.length}
          onClick={() => translate(batches, true)}>{copy.translateCover}</button>
      </div>
      <p className="explore-language-caption">{copy.coverNamesReview}</p>
    </>}
    {feedback}
    {children}
  </div>;

  const audio = renderAudio?.(target, () => generateAudio(selectedJobs), Boolean(selectedJobs.length));
  if (scope === "script") return <div className="explore-post-language">
    <p className="explore-language-caption tour-language-name">{copy.originalLanguage} · {tourLanguageName(target)}</p>
    {children}
    {audio}
    {feedback}
  </div>;

  return <div className="explore-post-language">
    <div className="explore-translation-toolbar">
      <div className="explore-translation-heading">
        <h3 id={languagesLabel}>{copy.selectedLanguages}</h3>
        <button type="button" className="explore-quiet-action" disabled={mediaBusy} onClick={onOpenLanguages}>{copy.manageLanguages}</button>
      </div>
      {languages.length ? <>
        <div className="explore-language-options" role="group" aria-labelledby={languagesLabel}>
          {languages.map(language => {
            const content = stop.translations?.[language];
            const script = Boolean(content?.text.trim());
            const hasAudio = Boolean(content?.audio);
            const label = script ? hasAudio ? copy.scriptAndAudioReady : copy.scriptReady
              : hasAudio ? copy.audioWithoutScript : copy.scriptAndAudioMissing;
            return <button type="button" key={language} aria-pressed={language === target} disabled={mediaBusy}
              onClick={() => onSelect?.(language)}>
              <span className="tour-language-name">{tourLanguageName(language)}</span>
              <small>{label}</small>
            </button>;
          })}
        </div>
        <div className="explore-actions">
          <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !batches.length}
            onClick={() => translate(batches)}>{languages.length === 1 ? copy.translatePost : copy.translateSelected}</button>
          {languages.length > 1 && <button type="button" disabled={mediaBusy || !allJobs.length}
            onClick={() => generateAudio(allJobs, true)}>{copy.narrateSelected}</button>}
        </div>
        <p className="explore-language-caption">{copy.languageHelp}</p>
      </> : <p className="explore-language-caption">{copy.noSelectedLanguages}</p>}
      {feedback}
    </div>
    {translatedLanguage && languages.includes(target) && <div className="explore-post-language" role="group" aria-label={tourLanguageName(target)}>
      {languages.length > 1 && selectedBatch && <button type="button" className="explore-quiet-action"
        disabled={mediaBusy || !guideLanguage(guide.language)} onClick={() => translate([selectedBatch])}>{copy.translatePost}</button>}
      <label>{copy.translatedStop}<input dir="auto" value={variant.title} maxLength={POST_FIELDS.title}
        onChange={event => writeVariant({ title: event.target.value })} /></label>
      <ManuscriptField script audio={variant.audio} label={copy.translatedScript} lang={target} rows={5} value={variant.text}
        maxLength={POST_FIELDS.text} onChange={event => writeVariant({ text: event.target.value })} />
      {audio}
      {storedVariant && <button type="button" className="explore-quiet-action" disabled={mediaBusy}
        onClick={removeVariant}>{copy.removeTranslation}</button>}
    </div>}
  </div>;
}
