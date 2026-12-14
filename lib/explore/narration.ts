import type { Guide } from "./guide";

export type NarrationJob = { stopId: string; text: string };

export function pendingNarrations(guide: Guide, language: string): NarrationJob[] {
  return guide.stops.flatMap(stop => {
    const script = language === guide.language ? stop : stop.translations?.[language];
    return script?.text.trim() && !script.audio ? [{ stopId: stop.id, text: script.text }] : [];
  });
}

export function applyNarration(guide: Guide, language: string, job: NarrationJob, audio: string): Guide {
  const index = guide.stops.findIndex(stop => stop.id === job.stopId);
  if (index < 0) return guide;
  const stop = guide.stops[index];
  const original = language === guide.language;
  const script = original ? stop : stop.translations?.[language];
  if (!script || script.text !== job.text || script.audio) return guide;
  const track = { audio, generatedAudio: true as const };
  const stops = guide.stops.slice();
  stops[index] = original
    ? { ...stop, ...track }
    : { ...stop, translations: { ...stop.translations, [language]: { ...script, ...track } } };
  return { ...guide, stops };
}
