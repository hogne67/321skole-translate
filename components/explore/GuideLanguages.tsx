"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { speechHeaders } from "@/lib/audio/headers.client";
import { MAX_GUIDE_FILE, type Guide, type GuideStop } from "@/lib/explore/guide";
import { guideLanguage, headingText, HEADING_FIELDS, postText, POST_FIELDS, type GuideHeading, type LocalizedPost, type PostText } from "@/lib/explore/localization";
import { applyGuideTranslation, hasText, pendingGuideTranslations } from "@/lib/explore/translation";
import { applyNarration, pendingNarrations, type NarrationJob } from "@/lib/explore/narration";
import { LANGUAGES } from "@/lib/languages";
import { ExploreAudio } from "./ExploreStopMedia";
import type { ExploreCopy } from "./copy";

export default function GuideLanguages({ guide, stop, copy, mediaBusy, onChange, onBusy }: {
  guide: Guide; stop: GuideStop; copy: ExploreCopy; mediaBusy: boolean;
  onChange: Dispatch<SetStateAction<Guide>>; onBusy: (busy: boolean) => void;
}) {
  const [target, setTarget] = useState(guide.language === "en" ? "nb" : "en");
  const [pending, setPending] = useState<"translate" | "translate_guide" | "speech" | "speech_guide" | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);
  const heading = guide.translations?.[target];
  const variant = stop.translations?.[target];
  const translatedLanguage = target !== guide.language;
  const batches = translatedLanguage ? pendingGuideTranslations(guide, target) : [];
  const jobs = pendingNarrations(guide, target);
  const hasNewWork = (status === copy.guideTranslated && batches.length) || (status === copy.guideNarrated && jobs.length);
  const visibleStatus = hasNewWork ? "" : status;
  const makingAudio = pending === "speech" || pending === "speech_guide";

  function writeStop(update: (item: GuideStop) => GuideStop) {
    onChange(current => ({ ...current, stops: current.stops.map(item => item.id === stop.id ? update(item) : item) }));
  }

  function writeVariant(next: LocalizedPost) {
    writeStop(item => ({ ...item, translations: { ...item.translations, [target]: next } }));
  }

  function writeHeading(patch: Partial<GuideHeading>) {
    if (heading) onChange(current => ({ ...current, translations: { ...current.translations, [target]: { ...heading, ...patch } } }));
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
      if (!stops.some(item => item.translations?.[target])) delete translations[target];
      return { ...current, stops, translations };
    });
  }

  async function translateStop() {
    onBusy(true);
    setPending("translate");
    setError("");
    setStatus("");
    try {
      const body = { action: "translate", language: target, sourceLanguage: guide.language,
        heading: heading ? { title: "", description: "" } : headingText(guide), stop: postText(stop) };
      const response = await fetch("/api/explore/language", {
        method: "POST", headers: await speechHeaders(), body: JSON.stringify(body),
      });
      if (!response.ok) {
        setError(response.status === 429 ? copy.languageQuota : copy.languageError);
        return;
      }
      const result: { heading: GuideHeading; stop: PostText } = await response.json();
      onChange(current => applyGuideTranslation(current, target, [stop.id], { heading: result.heading, stops: [result.stop] }));
    } catch {
      setError(copy.languageError);
    } finally {
      onBusy(false);
      setPending(null);
    }
  }

  async function generateAudio(language: string, queue: NarrationJob[], bulk = false) {
    if (!queue.length || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    onBusy(true);
    setPending(bulk ? "speech_guide" : "speech");
    setError("");
    setStatus("");
    let complete = 0;
    let draft = guide;
    try {
      const headers = await speechHeaders();
      for (const job of queue) {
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
      if (bulk && complete < queue.length) setStatus(complete ? copy.guideNarrationPartial : "");
      activeRequest.current = null;
      onBusy(false);
      setPending(null);
    }
  }

  async function translateGuide() {
    const controller = new AbortController();
    activeRequest.current = controller;
    onBusy(true);
    setPending("translate_guide");
    setError("");
    setStatus("");
    let translatedBatches = 0;
    let translatedStops = 0;
    const total = batches.reduce((count, batch) => count + batch.stops.length, 0);
    try {
      const headers = await speechHeaders();
      for (const batch of batches) {
        if (total) setStatus(`${translatedStops} / ${total}`);
        const response = await fetch("/api/explore/language", {
          method: "POST", headers, signal: controller.signal,
          body: JSON.stringify({
            action: "translate_guide", language: target, sourceLanguage: guide.language,
            heading: batch.heading, stops: batch.stops.map(stop => stop.text),
          }),
        });
        if (!response.ok) {
          setError(response.status === 429 ? copy.languageQuota : copy.languageError);
          return;
        }
        const result: { heading: GuideHeading; stops: PostText[] } = await response.json();
        if (!Array.isArray(result.stops) || result.stops.length !== batch.stops.length) throw new Error("Incomplete translation");
        onChange(current => applyGuideTranslation(current, target, batch.stops.map(stop => stop.id), result));
        translatedBatches++;
        translatedStops += batch.stops.length;
      }
      setStatus(copy.guideTranslated);
    } catch {
      if (!controller.signal.aborted) setError(copy.languageError);
    } finally {
      activeRequest.current = null;
      if (translatedBatches < batches.length) setStatus(translatedBatches ? copy.guideTranslationPartial : "");
      onBusy(false);
      setPending(null);
    }
  }

  function narration(language: string, item: LocalizedPost) {
    return (
      <button type="button" disabled={mediaBusy || !item.text.trim() || Boolean(item.audio) || !guideLanguage(language)}
        onClick={() => generateAudio(language, [{ stopId: stop.id, text: item.text }])}>
        {language === guide.language ? copy.narrateOriginal : copy.narrate}
      </button>
    );
  }

  return (
    <section className="explore-language">
      <h3>{copy.languageTools}</h3>
      <p>{copy.languageHelp}</p>
      <div className="explore-actions">{narration(guide.language, stop)}</div>
      <label>{copy.targetLanguage}
        <select value={target} onChange={event => { setTarget(event.target.value); setError(""); setStatus(""); }}>
          <option value={guide.language}>{guideLanguage(guide.language)?.label ?? guide.language} · {copy.originalPost}</option>
          {LANGUAGES.filter(language => language.code !== guide.language).map(({ code, label }) => (
            <option key={code} value={code}>{label}{stop.translations?.[code] ? " ✓" : ""}</option>
          ))}
        </select>
      </label>
      <div className="explore-actions">
        {translatedLanguage && <>
          <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !batches.length}
            onClick={translateGuide}>{heading ? copy.translateRemaining : copy.translateGuide}</button>
          {!variant && <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !hasText(postText(stop))}
            onClick={translateStop}>{copy.translatePost}</button>}
        </>}
        <button type="button" disabled={mediaBusy || !guideLanguage(target) || !jobs.length}
          onClick={() => generateAudio(target, jobs, true)}>{copy.narrateGuide}</button>
      </div>
      {heading && (
        <div className="explore-language-form" role="group" aria-label={guideLanguage(target)?.label}>
          <label>{copy.translatedTitle}<input dir="auto" value={heading.title} maxLength={HEADING_FIELDS.title}
            onChange={event => writeHeading({ title: event.target.value })} /></label>
          <label>{copy.translatedIntro}<textarea dir="auto" rows={2} value={heading.description} maxLength={HEADING_FIELDS.description}
            onChange={event => writeHeading({ description: event.target.value })} /></label>
          {variant && <>
            <label>{copy.translatedStop}<input dir="auto" value={variant.title} maxLength={POST_FIELDS.title}
              onChange={event => writeVariant({ ...variant, title: event.target.value })} /></label>
            <label>{copy.translatedScript}<textarea dir="auto" rows={4} value={variant.text} maxLength={POST_FIELDS.text}
              onChange={event => writeVariant({ ...variant, text: event.target.value,
                ...(variant.generatedAudio ? { audio: "", generatedAudio: undefined } : {}) })} /></label>
            {stop.image && <label>{copy.alt}<input dir="auto" value={variant.imageAlt} maxLength={POST_FIELDS.imageAlt}
              onChange={event => writeVariant({ ...variant, imageAlt: event.target.value })} /></label>}
            {(stop.clue || variant.clue) && <label>{copy.clue}<textarea dir="auto" rows={2} value={variant.clue} maxLength={POST_FIELDS.clue}
              onChange={event => writeVariant({ ...variant, clue: event.target.value })} /></label>}
            {(stop.answer || variant.answer) && <label>{copy.answer}<input dir="auto" value={variant.answer} maxLength={POST_FIELDS.answer}
              onChange={event => writeVariant({ ...variant, answer: event.target.value })} /></label>}
            {variant.audio && <ExploreAudio source={variant.audio} copy={copy} />}
            <div className="explore-actions">
              {variant.audio ? <button type="button" onClick={() => writeVariant({ ...variant, audio: "", generatedAudio: undefined })}>{copy.removeMedia}</button>
                : narration(target, variant)}
              <button type="button" onClick={removeVariant}>{copy.removeTranslation}</button>
            </div>
          </>}
        </div>
      )}
      <p role="status" hidden={!pending && !visibleStatus}>
        {makingAudio ? copy.narrationBusy : pending ? copy.translationBusy : ""}
        {pending && visibleStatus ? " " : ""}{visibleStatus}
      </p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
