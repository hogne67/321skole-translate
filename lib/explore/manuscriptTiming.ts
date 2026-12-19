import { countWords } from "@/lib/writingStation/levels";
import type { Guide } from "./guide";

// Same pace as the audio reading tool. Short stops have no minimum recording time.
export const NARRATION_WORDS_PER_MINUTE = 115;

export function narrationSeconds(words: number) {
  return Math.round(words * 60 / NARRATION_WORDS_PER_MINUTE);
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
