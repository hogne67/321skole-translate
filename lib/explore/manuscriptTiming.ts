import { countWords } from "@/lib/writingStation/levels";
import type { Guide } from "./guide";

// Same pace as the audio reading tool. Short stops have no minimum recording time.
export const NARRATION_WORDS_PER_MINUTE = 115;

// No entry means pending. null means the file could not be measured.
export type AudioDurations = ReadonlyMap<string, number | null>;

export function narrationSeconds(words: number) {
  return Math.round(words * 60 / NARRATION_WORDS_PER_MINUTE);
}

export function routeNarration(guide: Guide, language: string, durations: AudioDurations) {
  let recordedSeconds = 0;
  let estimatedWords = 0;
  let measured = 0;
  let estimated = 0;
  let pending = 0;
  let unknown = 0;
  for (const stop of guide.stops) {
    const content = language === guide.language ? stop : stop.translations?.[language];
    if (!content) continue;
    if (content.audio) {
      const seconds = durations.get(content.audio);
      if (seconds === undefined) {
        pending++;
        continue;
      }
      if (seconds !== null && Number.isFinite(seconds) && seconds > 0) {
        recordedSeconds += seconds;
        measured++;
        continue;
      }
      unknown++;
    }
    const words = countWords(content.text);
    if (words) {
      estimated++;
      estimatedWords += words;
    }
  }
  const seconds = recordedSeconds + estimatedWords * 60 / NARRATION_WORDS_PER_MINUTE;
  return { recordedSeconds, estimatedWords, measured, estimated, pending, unknown, seconds };
}

export function routeManuscriptStats(guide: Guide, language: string) {
  const original = language === guide.language;
  const intro = original ? guide.description : guide.translations?.[language]?.description;
  let scripts = 0;
  let scriptWords = 0;
  for (const stop of guide.stops) {
    // Count authored text in this language, even when a viewer could fall back to the original.
    const text = original ? stop.text : stop.translations?.[language]?.text;
    const words = countWords(text ?? "");
    if (words) scripts++;
    scriptWords += words;
  }
  return { scripts, scriptWords, totalWords: scriptWords + countWords(intro ?? "") };
}
