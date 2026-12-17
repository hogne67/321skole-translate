"use client";

import { useEffect, useId, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { speechHeaders } from "@/lib/audio/headers.client";
import { MAX_GUIDE_FILE, type Guide, type GuideStop } from "@/lib/explore/guide";
import { EMPTY_POST_TRANSLATION, guideLanguage, HEADING_FIELDS, POST_FIELDS, readLocalizedFields, updatePostTranslation, type GuideHeading, type LocalizedPost, type PostText } from "@/lib/explore/localization";
import { applyGuideHeadingTranslation, applyPostTranslation, hasText, missingGuideHeading, missingPostText } from "@/lib/explore/translation";
import { applyNarration, pendingNarrations, type NarrationJob } from "@/lib/explore/narration";
import type { ExploreCopy } from "./copy";

type TranslationTask = { language: string; heading: GuideHeading; stops: { id: string; text: PostText }[] };
type SpeechTask = NarrationJob & { language: string };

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
  const [pending, setPending] = useState<"translation" | "audio" | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  const languagesLabel = useId();
  useEffect(() => () => activeRequest.current?.abort(), []);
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
  const visibleStatus = hasNewWork || (cover && !languages.length) ? "" : status;

  function writeVariant(patch: Partial<LocalizedPost>) {
    onChange(current => updatePostTranslation(current, stop.id, target, patch));
  }

  function removeVariant() {
    setStatus("");
    onChange(current => {
      const stops = current.stops.map(item => {
        if (item.id !== stop.id) return item;
        const translations = { ...item.translations };
        delete translations[target];
        return { ...item, translations };
      });
      const translations = { ...current.translations };
      if (!stops.some(item => item.translations?.[target]) && (!heading || !hasText(heading))) delete translations[target];
      return { ...current, stops, translations };
    });
  }

  function begin(kind: "translation" | "audio") {
    if (activeRequest.current) return null;
    const controller = new AbortController();
    activeRequest.current = controller;
    onBusy(true);
    setPending(kind);
    setError("");
    setStatus("");
    return controller;
  }

  function finish() {
    activeRequest.current = null;
    onBusy(false);
    setPending(null);
  }

  async function generateAudio(queue: SpeechTask[], bulk = false) {
    if (!queue.length) return;
    const controller = begin("audio");
    if (!controller) return;
    let complete = 0;
    let draft = guide;
    try {
      const headers = await speechHeaders();
      for (const { language, ...job } of queue) {
        if (bulk) setStatus(`${complete} / ${queue.length}`);
        const response = await fetch("/api/explore/language", {
          method: "POST", headers, signal: controller.signal,
          body: JSON.stringify({ action: "speech", language, text: job.text }),
        });
        if (!response.ok) {
          setError(response.status === 429 ? copy.languageQuota : copy.languageError);
          return;
        }
        const { audio } = await response.json();
        controller.signal.throwIfAborted();
        if (typeof audio !== "string" || !audio.startsWith("data:audio/mpeg;base64,")) throw new Error("Invalid narration");
        const next = applyNarration(draft, language, job, audio);
        if (new TextEncoder().encode(JSON.stringify(next)).byteLength > MAX_GUIDE_FILE) {
          setError(copy.guideAudioTooLarge);
          return;
        }
        draft = next;
        onChange(current => applyNarration(current, language, job, audio));
        complete++;
      }
      if (bulk) setStatus(copy.guideNarrated);
    } catch {
      if (!controller.signal.aborted) setError(copy.languageError);
    } finally {
      if (bulk && complete < queue.length) setStatus(complete ? copy.postLanguagePartial : "");
      finish();
    }
  }

  async function translate(queue = batches) {
    if (!queue.length) return;
    const controller = begin("translation");
    if (!controller) return;
    let translatedBatches = 0;
    const total = queue.length;
    try {
      const headers = await speechHeaders();
      for (const batch of queue) {
        if (total > 1) setStatus(`${translatedBatches} / ${total}`);
        const response = await fetch("/api/explore/language", {
          method: "POST", headers, signal: controller.signal,
          body: JSON.stringify({
            action: "translate_guide", language: batch.language, sourceLanguage: guide.language,
            heading: batch.heading, stops: batch.stops.map(item => item.text),
          }),
        });
        if (!response.ok) {
          setError(response.status === 429 ? copy.languageQuota : copy.languageError);
          return;
        }
        const result: { heading: GuideHeading; stops: PostText[] } = await response.json();
        controller.signal.throwIfAborted();
        if (!Array.isArray(result.stops) || result.stops.length !== batch.stops.length) throw new Error("Incomplete translation");
        if (cover) {
          const heading = readLocalizedFields(HEADING_FIELDS, result.heading);
          onChange(current => current.language === guide.language
            ? applyGuideHeadingTranslation(current, batch.language, batch.heading, heading) : current);
        } else {
          onChange(current => applyPostTranslation(current, stop.id, batch.language, batch.stops[0].text, result.stops[0]));
        }
        translatedBatches++;
      }
      setStatus(cover ? copy.coverTranslated : copy.postTranslated);
    } catch {
      if (!controller.signal.aborted) setError(copy.languageError);
    } finally {
      if (translatedBatches < queue.length) {
        setStatus(translatedBatches ? copy.postLanguagePartial : "");
      }
      finish();
    }
  }

  const feedback = <>
    <p className="explore-language-feedback" role="status" hidden={!pending && !visibleStatus}>
      {pending === "audio" ? copy.narrationBusy : pending ? copy.translationBusy : ""}
      {pending && visibleStatus ? " " : ""}{visibleStatus}
    </p>
    {error && (!cover || languages.length > 0) && <p className="explore-language-feedback" role="alert">{error}</p>}
  </>;

  if (cover) return <div className="explore-cover-translations">
    {languages.length > 0 && <>
      <div className="explore-actions">
        <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !batches.length}
          onClick={() => translate()}>{copy.translateCover}</button>
      </div>
      <p className="explore-language-caption">{copy.coverNamesReview}</p>
    </>}
    {feedback}
    {children}
  </div>;

  const audio = renderAudio?.(target, () => generateAudio(selectedJobs), Boolean(selectedJobs.length));
  if (scope === "script") return <div className="explore-post-language">
    <p className="explore-language-caption">{copy.originalLanguage} · {guideLanguage(target)?.label ?? target}</p>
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
              <span>{guideLanguage(language)?.label ?? language}</span>
              <small>{label}</small>
            </button>;
          })}
        </div>
        <div className="explore-actions">
          <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !batches.length}
            onClick={() => translate()}>{languages.length === 1 ? copy.translatePost : copy.translateSelected}</button>
          {languages.length > 1 && <button type="button" disabled={mediaBusy || !allJobs.length}
            onClick={() => generateAudio(allJobs, true)}>{copy.narrateSelected}</button>}
        </div>
        <p className="explore-language-caption">{copy.languageHelp}</p>
      </> : <p className="explore-language-caption">{copy.noSelectedLanguages}</p>}
      {feedback}
    </div>
    {translatedLanguage && languages.includes(target) && <div className="explore-post-language" role="group" aria-label={guideLanguage(target)?.label ?? target}>
      {languages.length > 1 && selectedBatch && <button type="button" className="explore-quiet-action"
        disabled={mediaBusy || !guideLanguage(guide.language)} onClick={() => translate([selectedBatch])}>{copy.translatePost}</button>}
      <label>{copy.translatedStop}<input dir="auto" value={variant.title} maxLength={POST_FIELDS.title}
        onChange={event => writeVariant({ title: event.target.value })} /></label>
      <label>{copy.translatedScript}<textarea dir="auto" rows={5} value={variant.text} maxLength={POST_FIELDS.text}
        onChange={event => writeVariant({ text: event.target.value,
          ...(variant.generatedAudio ? { audio: "", generatedAudio: undefined } : {}) })} /></label>
      {audio}
      {storedVariant && <button type="button" className="explore-quiet-action" disabled={mediaBusy}
        onClick={removeVariant}>{copy.removeTranslation}</button>}
    </div>}
  </div>;
}
