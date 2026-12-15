import type { Guide } from "./guide";
import { headingText, postText, type GuideHeading, type PostText } from "./localization";

export const MAX_TRANSLATION_STOPS = 5;
export const MAX_TRANSLATION_CHARS = 6500;

type Batch = { heading: GuideHeading; stops: Array<{ id: string; text: PostText }> };
type Translation = { heading: GuideHeading; stops: PostText[] };

export function textLength(text: Record<string, string>) {
  return Object.values(text).reduce((length, field) => length + field.length, 0);
}

export function hasText(text: Record<string, string>) {
  return Object.values(text).some(field => field.trim());
}

export function pendingGuideTranslations(guide: Guide, language: string) {
  const current = guide.translations?.[language];
  const source = headingText(guide);
  const heading = {
    title: current?.title.trim() ? "" : source.title,
    description: current?.description.trim() ? "" : source.description,
  };
  const batches: Batch[] = [];
  let batch: Batch = { heading, stops: [] };
  let chars = textLength(heading);
  for (const stop of guide.stops) {
    const variant = stop.translations?.[language];
    if (variant && hasText(postText(variant))) continue;
    const text = postText(stop);
    if (!hasText(text)) continue;
    const size = textLength(text);
    if (batch.stops.length >= MAX_TRANSLATION_STOPS || chars + size > MAX_TRANSLATION_CHARS) {
      batches.push(batch);
      batch = { heading: { title: "", description: "" }, stops: [] };
      chars = 0;
    }
    batch.stops.push({ id: stop.id, text });
    chars += size;
  }
  if (batch.stops.length || hasText(batch.heading)) batches.push(batch);
  return batches;
}

export function applyGuideTranslation(guide: Guide, language: string, stopIds: string[], result: Translation): Guide {
  if (stopIds.length !== result.stops.length) throw new Error("Incomplete translation");
  const heading = guide.translations?.[language];
  const stopsById = new Map(stopIds.map((id, index) => [id, result.stops[index]]));
  return {
    ...guide,
    translations: {
      ...guide.translations,
      [language]: {
        title: heading?.title.trim() ? heading.title : result.heading.title,
        description: heading?.description.trim() ? heading.description : result.heading.description,
      },
    },
    stops: guide.stops.map(stop => {
      const translated = stopsById.get(stop.id);
      const variant = stop.translations?.[language];
      if (!translated || (variant && hasText(postText(variant)))) return stop;
      return { ...stop, translations: { ...stop.translations, [language]: { ...translated, audio: variant?.audio ?? "" } } };
    }),
  };
}
