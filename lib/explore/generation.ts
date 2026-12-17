import { LANGUAGES } from "@/lib/languages";
import { GUIDE_LEVELS, emptyStop, type Guide, type GuideStop } from "./guide";
import { POST_FIELDS } from "./localization";

export const EXPLORE_CATEGORIES = ["walk", "bus", "train", "boat", "puzzle", "history", "children", "nature"] as const;
export const MAX_SUGGESTED_STOPS = 8;
export const MIN_SCRIPT_WORDS = 20;
export const MAX_SCRIPT_WORDS = 250;

export type ExploreCategory = typeof EXPLORE_CATEGORIES[number];
export type ExplorePlan = { place: string; categories: ExploreCategory[]; count: number; words: number; notes: string };
export const DEFAULT_EXPLORE_PLAN: ExplorePlan = { place: "", categories: [], count: 3, words: 80, notes: "" };
export type GeneratedStop = Pick<GuideStop, "title" | "text" | "clue">;

type GenerationContext = Omit<ExplorePlan, "count"> & { topic: string; language: string; level: Guide["level"] };
export type ExploreGeneration = GenerationContext & (
  { mode: "route" | "legacy"; count: number } | { mode: "stop"; stopTitle: string; focus: string }
);

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function boundedText(value: unknown, max: number) {
  return typeof value === "string" && value.length <= max ? value.trim() : undefined;
}

function validInteger(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function readCategories(value: unknown) {
  if (!Array.isArray(value) || value.length > EXPLORE_CATEGORIES.length) return undefined;
  const valid = EXPLORE_CATEGORIES.filter(category => value.includes(category));
  return valid.length === value.length ? valid : undefined;
}

export function validScriptLength(value: unknown): value is number {
  return validInteger(value, MIN_SCRIPT_WORDS, MAX_SCRIPT_WORDS);
}

export function restoreExplorePlan(value: unknown): ExplorePlan {
  const plan = record(value);
  return {
    place: boundedText(plan.place, 140) ?? "",
    categories: readCategories(plan.categories) ?? [],
    count: validInteger(plan.count, 1, MAX_SUGGESTED_STOPS) ? plan.count : DEFAULT_EXPLORE_PLAN.count,
    words: typeof plan.words === "number" && Number.isFinite(plan.words) ? plan.words : DEFAULT_EXPLORE_PLAN.words,
    notes: boundedText(plan.notes, 650) ?? "",
  };
}

export function availableSuggestionSlots(stops: GuideStop[], capacity: number) {
  const placeholder = stops.length === 1 ? emptyStop(stops[0].id) : null;
  const onlyPlaceholder = placeholder && Object.entries(stops[0]).every(([key, value]) => value === placeholder[key as keyof GuideStop]);
  return capacity - (onlyPlaceholder ? 0 : stops.length);
}

export function parseExploreGeneration(value: unknown): ExploreGeneration | null {
  const input = record(value);
  const topic = boundedText(input.topic, 120);
  const language = LANGUAGES.find(({ code }) => code === input.language)?.label;
  const level = GUIDE_LEVELS.find(item => item === input.level);
  if (topic === undefined || !language || !level) return null;
  const context = { topic, language, level };

  // Older browser tabs sent a topic and requested three generic stops.
  if (input.mode === undefined) {
    return topic ? { ...DEFAULT_EXPLORE_PLAN, ...context, mode: "legacy" } : null;
  }
  const place = boundedText(input.place, 140);
  const notes = boundedText(input.notes, 650);
  const categories = readCategories(input.categories);
  if (place === undefined || notes === undefined || !categories || !validScriptLength(input.words)) return null;
  const planned = { ...context, place, notes, categories, words: input.words };

  if (input.mode === "route") {
    if (!place || !validInteger(input.count, 1, MAX_SUGGESTED_STOPS)) return null;
    return { ...planned, mode: "route", count: input.count };
  }
  if (input.mode === "stop") {
    const stopTitle = boundedText(input.stopTitle, POST_FIELDS.title);
    const focus = boundedText(input.focus, 650);
    if (!stopTitle || focus === undefined) return null;
    return { ...planned, mode: "stop", stopTitle, focus };
  }
  return null;
}

export function readGeneratedStops(value: unknown, count: number): GeneratedStop[] | null {
  const { stops } = record(value);
  if (!Array.isArray(stops) || stops.length !== count) return null;
  const result: GeneratedStop[] = [];
  for (const item of stops) {
    const stop = record(item);
    const title = boundedText(stop.title, POST_FIELDS.title);
    const text = boundedText(stop.text, POST_FIELDS.text);
    const clue = boundedText(stop.clue, POST_FIELDS.clue);
    if (!title || !text || clue === undefined) return null;
    result.push({ title, text, clue });
  }
  return result;
}
