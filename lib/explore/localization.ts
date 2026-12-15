import { LANGUAGES } from "@/lib/languages";
import type { Guide } from "./guide";

export const HEADING_FIELDS = { title: 120, description: 1000 };
export const POST_FIELDS = { title: 120, text: 4000, imageAlt: 250, clue: 600, answer: 300 };

export type GuideHeading = Record<keyof typeof HEADING_FIELDS, string>;
export type PostText = Record<keyof typeof POST_FIELDS, string>;
export type LocalizedPost = PostText & { audio: string; generatedAudio?: true };

export const EMPTY_POST_TRANSLATION: LocalizedPost = {
  title: "", text: "", imageAlt: "", clue: "", answer: "", audio: "",
};

export function updatePostTranslation(guide: Guide, stopId: string, language: string, patch: Partial<LocalizedPost>): Guide {
  return {
    ...guide,
    translations: { ...guide.translations, [language]: guide.translations?.[language] ?? { title: "", description: "" } },
    stops: guide.stops.map(stop => stop.id === stopId ? {
      ...stop,
      translations: {
        ...stop.translations,
        [language]: { ...(stop.translations?.[language] ?? EMPTY_POST_TRANSLATION), ...patch },
      },
    } : stop),
  };
}

export function guideLanguage(code: unknown) {
  return LANGUAGES.find(item => item.code === code);
}

export function readLocalizedFields<T extends Record<string, number>>(limits: T, raw: unknown): Record<keyof T, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid translation");
  const values = raw as Record<string, unknown>;
  return Object.fromEntries(Object.entries(limits).map(([key, limit]) => {
    const value = values[key];
    if (typeof value !== "string" || value.length > limit) throw new Error("Invalid translation");
    return [key, value];
  })) as Record<keyof T, string>;
}

export function headingText({ title, description }: GuideHeading): GuideHeading {
  return { title, description };
}

export function postText({ title, text, imageAlt, clue, answer }: PostText): PostText {
  return { title, text, imageAlt, clue, answer };
}
