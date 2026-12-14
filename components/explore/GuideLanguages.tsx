"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { speechHeaders } from "@/lib/audio/headers.client";
import type { Guide, GuideStop } from "@/lib/explore/guide";
import { guideLanguage, headingText, HEADING_FIELDS, postText, POST_FIELDS, type GuideHeading, type LocalizedPost, type PostText } from "@/lib/explore/localization";
import { applyGuideTranslation, hasText, pendingGuideTranslations } from "@/lib/explore/translation";
import { LANGUAGES } from "@/lib/languages";
import { ExploreAudio } from "./ExploreStopMedia";
import type { ExploreCopy } from "./copy";

export default function GuideLanguages({ guide, stop, copy, mediaBusy, onChange, onBusy }: {
  guide: Guide; stop: GuideStop; copy: ExploreCopy; mediaBusy: boolean;
  onChange: Dispatch<SetStateAction<Guide>>; onBusy: (busy: boolean) => void;
}) {
  const [target, setTarget] = useState(guide.language === "en" ? "nb" : "en");
  const [pending, setPending] = useState<"translate" | "translate_guide" | "speech" | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const bulkRequest = useRef<AbortController | null>(null);
  useEffect(() => () => bulkRequest.current?.abort(), []);
  const heading = guide.translations?.[target];
  const variant = stop.translations?.[target];
  const batches = pendingGuideTranslations(guide, target);
  const visibleStatus = status === copy.guideTranslated && batches.length ? "" : status;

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

  async function requestLanguage(action: "translate" | "speech", language: string, text?: string) {
    onBusy(true);
    setPending(action);
    setError("");
    setStatus("");
    try {
      const body = action === "translate"
        ? { action, language, sourceLanguage: guide.language, heading: heading ? { title: "", description: "" } : headingText(guide), stop: postText(stop) }
        : { action, language, text };
      const response = await fetch("/api/explore/language", {
        method: "POST", headers: await speechHeaders(), body: JSON.stringify(body),
      });
      if (!response.ok) {
        setError(response.status === 429 ? copy.languageQuota : copy.languageError);
        return;
      }
      if (action === "translate") {
        const result: { heading: GuideHeading; stop: PostText } = await response.json();
        onChange(current => applyGuideTranslation(current, language, [stop.id], { heading: result.heading, stops: [result.stop] }));
      } else {
        const { audio }: { audio: string } = await response.json();
        if (language === guide.language) writeStop(item => ({ ...item, audio, generatedAudio: true }));
        else if (variant) writeVariant({ ...variant, audio, generatedAudio: true });
      }
    } catch {
      setError(copy.languageError);
    } finally {
      onBusy(false);
      setPending(null);
    }
  }

  async function translateGuide() {
    const controller = new AbortController();
    bulkRequest.current = controller;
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
      bulkRequest.current = null;
      if (translatedBatches < batches.length) setStatus(translatedBatches ? copy.guideTranslationPartial : "");
      onBusy(false);
      setPending(null);
    }
  }

  function narration(language: string, item: LocalizedPost) {
    return (
      <button type="button" disabled={mediaBusy || !item.text.trim() || Boolean(item.audio) || !guideLanguage(language)}
        onClick={() => requestLanguage("speech", language, item.text)}>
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
          {LANGUAGES.filter(language => language.code !== guide.language).map(({ code, label }) => (
            <option key={code} value={code}>{label}{stop.translations?.[code] ? " ✓" : ""}</option>
          ))}
        </select>
      </label>
      <div className="explore-actions">
        <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !batches.length}
          onClick={translateGuide}>{heading ? copy.translateRemaining : copy.translateGuide}</button>
        {!variant && <button type="button" disabled={mediaBusy || !guideLanguage(guide.language) || !hasText(postText(stop))}
          onClick={() => requestLanguage("translate", target)}>{copy.translatePost}</button>}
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
        {pending === "speech" ? copy.narrationBusy : pending ? copy.translationBusy : ""}
        {pending && visibleStatus ? " " : ""}{visibleStatus}
      </p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
