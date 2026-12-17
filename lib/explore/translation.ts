import type { Guide, GuideStop } from "./guide";
import { HEADING_FIELDS, POST_FIELDS, postText, updatePostTranslation, type GuideHeading, type PostText } from "./localization";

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

export function missingGuideHeading(guide: Guide, language: string): GuideHeading {
  const current = guide.translations?.[language];
  return {
    title: current?.title.trim() ? "" : guide.title,
    description: current?.description.trim() ? "" : guide.description,
  };
}

export function applyGuideHeadingTranslation(guide: Guide, language: string, source: GuideHeading, translated: GuideHeading): Guide {
  if (language === guide.language) return guide;
  const heading = { title: "", description: "", ...guide.translations?.[language] };
  const fields = Object.keys(HEADING_FIELDS) as (keyof GuideHeading)[];
  let changed = false;
  for (const field of fields) {
    if (source[field].trim() && guide[field] === source[field] && !heading[field].trim() && translated[field].trim()) {
      heading[field] = translated[field];
      changed = true;
    }
  }
  return changed ? { ...guide, translations: { ...guide.translations, [language]: heading } } : guide;
}

export function pendingGuideTranslations(guide: Guide, language: string, scope: "guide" | "posts" = "guide") {
  if (language === guide.language) return [];
  const heading = scope === "posts" ? { title: "", description: "" } : missingGuideHeading(guide, language);
  const batches: Batch[] = [];
  let batch: Batch = { heading, stops: [] };
  let chars = textLength(heading);
  for (const stop of guide.stops) {
    const variant = stop.translations?.[language];
    if (scope === "guide" && variant && hasText(postText(variant))) continue;
    const text = scope === "posts" ? missingPostText(stop, language) : postText(stop);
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

const postFields = Object.keys(POST_FIELDS) as (keyof PostText)[];

export function missingPostText(stop: GuideStop, language: string): PostText {
  const text = postText(stop);
  const variant = stop.translations?.[language];
  for (const field of postFields) {
    if (variant?.[field].trim()) text[field] = "";
  }
  return text;
}

export function applyPostTranslation(guide: Guide, stopId: string, language: string, source: PostText, translated: PostText): Guide {
  const stop = guide.stops.find(item => item.id === stopId);
  if (!stop || language === guide.language) return guide;
  const existing = stop.translations?.[language];
  const patch: Partial<PostText> = {};
  for (const field of postFields) {
    if (source[field].trim() && stop[field] === source[field] && !existing?.[field].trim() && translated[field]?.trim()) {
      patch[field] = translated[field];
    }
  }
  return Object.keys(patch).length ? updatePostTranslation(guide, stopId, language, patch) : guide;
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
