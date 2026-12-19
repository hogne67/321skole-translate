"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { speechHeaders } from "@/lib/audio/headers.client";
import { MAX_GUIDE_FILE, type Guide } from "@/lib/explore/guide";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { HEADING_FIELDS, POST_FIELDS, readLocalizedFields, type GuideHeading, type PostText } from "@/lib/explore/localization";
import { applyGuideHeadingTranslation, applyPostTranslation } from "@/lib/explore/translation";
import { applyNarration, type NarrationJob } from "@/lib/explore/narration";
import type { ExploreCopy } from "./copy";

export type TranslationTask = { language: string; heading: GuideHeading; stops: { id: string; text: PostText }[] };
export type SpeechTask = NarrationJob & { language: string };

export function useGuideLanguageJobs(guide: Guide, copy: ExploreCopy,
  onChange: Dispatch<SetStateAction<Guide>>, onBusy: (busy: boolean) => void) {
  const [pending, setPending] = useState<"translation" | "audio" | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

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
        if (bulk) setStatus(`${complete + 1} / ${queue.length} · ${tourLanguageName(language)}`);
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

  async function translate(queue: TranslationTask[], cover = false) {
    if (!queue.length) return;
    const controller = begin("translation");
    if (!controller) return;
    let draft = guide;
    let translatedBatches = 0;
    const total = queue.length;
    try {
      const headers = await speechHeaders();
      for (const batch of queue) {
        setStatus(`${translatedBatches + 1} / ${total} · ${tourLanguageName(batch.language)}`);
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
        const heading = readLocalizedFields(HEADING_FIELDS, result.heading);
        const fields = result.stops.map(stop => readLocalizedFields(POST_FIELDS, stop));
        const merge = (current: Guide) => {
          if (current.language !== guide.language) return current;
          if (cover) return applyGuideHeadingTranslation(current, batch.language, batch.heading, heading);
          return batch.stops.reduce((next, item, index) =>
            applyPostTranslation(next, item.id, batch.language, item.text, fields[index]), current);
        };
        draft = merge(draft);
        if (new TextEncoder().encode(JSON.stringify(draft)).byteLength > MAX_GUIDE_FILE) {
          setError(copy.translationTooLarge);
          return;
        }
        onChange(merge);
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

  function feedback(hideStatus = false, hideError = false) {
    const visible = hideStatus && !pending ? "" : status;
    return <>
      <p className="explore-language-feedback" role="status" hidden={!pending && !visible}>
        {pending === "audio" ? copy.narrationBusy : pending ? copy.translationBusy : ""}
        {pending && visible ? " " : ""}{visible}
      </p>
      {error && !hideError && <p className="explore-language-feedback" role="alert">{error}</p>}
    </>;
  }

  return { translate, generateAudio, feedback, status, reset: () => { setError(""); setStatus(""); } };
}
