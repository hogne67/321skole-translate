import { FACT_LIMIT, MANUSCRIPT_BATCH, readAuthoredStops, readManuscripts, type AuthoredStop } from "./routeManuscript";
import { LANGUAGES } from "@/lib/languages";
import { GUIDE_LEVELS, MAX_STOPS, emptyStop, type Guide, type GuideStop } from "./guide";
import { POST_FIELDS } from "./localization";
import { isTourTimingOptions, type TourTimingOptions } from "./tourTimingOptions";

export const EXPLORE_CATEGORIES = ["walk", "bus", "train", "boat", "puzzle", "history", "statues", "children", "nature"] as const;
export const MAX_SUGGESTED_STOPS = 8;
export const MAX_KNOWN_STOPS_TEXT = MAX_SUGGESTED_STOPS * (POST_FIELDS.title + 2);
export const MAX_STOP_LOCATION = 140;
export const MIN_SCRIPT_WORDS = 20;
export const MAX_SCRIPT_WORDS = 250;

export type ExploreCategory = typeof EXPLORE_CATEGORIES[number];
export type ExplorePlan = {
  place: string; categories: ExploreCategory[]; count: number; words: number; notes: string; knownStops: string;
  stopFacts?: Record<string, string>;
  timing?: TourTimingOptions;
};
export const DEFAULT_EXPLORE_PLAN: ExplorePlan = { place: "", categories: [], count: 3, words: 80, notes: "", knownStops: "" };
export type GeneratedStop = Pick<GuideStop, "title" | "text" | "clue">;

type GenerationContext = Omit<ExplorePlan, "count" | "knownStops" | "stopFacts" | "timing"> & { topic: string; language: string; level: Guide["level"] };
export type ExploreGeneration = GenerationContext & (
  { mode: "legacy"; count: number }
  | { mode: "manuscripts"; stops: AuthoredStop[]; offset: number }
  | { mode: "route"; count: number; knownStops?: string[] }
  | { mode: "stop"; stopTitle: string; focus: string; stopLocation?: string }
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

function stopNameKey(name: string) {
  return name.normalize("NFC").toLowerCase().replace(/\s+/g, " ");
}

export function readKnownStops(value: unknown): string[] | null {
  const source = boundedText(value, MAX_KNOWN_STOPS_TEXT);
  if (source === undefined) return null;
  const names = source.split(/\r?\n/).map(name => name.trim()).filter(Boolean);
  if (names.some(name => name.length > POST_FIELDS.title)) return null;
  const distinct = new Map<string, string>();
  for (const name of names) {
    const key = stopNameKey(name);
    if (!distinct.has(key)) distinct.set(key, name);
  }
  return distinct.size <= MAX_SUGGESTED_STOPS ? [...distinct.values()] : null;
}

export function validScriptLength(value: unknown): value is number {
  return validInteger(value, MIN_SCRIPT_WORDS, MAX_SCRIPT_WORDS);
}

export function restoreExplorePlan(value: unknown): ExplorePlan {
  const plan = record(value);
  const facts = Object.entries(record(plan.stopFacts)).filter(([id, note]) =>
    /^[a-z0-9-]{1,64}$/i.test(id) && typeof note === "string" && note.trim() && note.length <= FACT_LIMIT).slice(0, MAX_STOPS);
  return {
    ...(facts.length ? { stopFacts: Object.fromEntries(facts) as Record<string, string> } : {}),
    ...(isTourTimingOptions(plan.timing) ? { timing: plan.timing } : {}),
    place: boundedText(plan.place, 140) ?? "",
    categories: readCategories(plan.categories) ?? [],
    count: validInteger(plan.count, 1, MAX_SUGGESTED_STOPS) ? plan.count : DEFAULT_EXPLORE_PLAN.count,
    words: typeof plan.words === "number" && Number.isFinite(plan.words) ? plan.words : DEFAULT_EXPLORE_PLAN.words,
    notes: boundedText(plan.notes, 650) ?? "",
    knownStops: boundedText(plan.knownStops, MAX_KNOWN_STOPS_TEXT) ?? "",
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
    return topic ? { ...context, place: "", categories: [], words: DEFAULT_EXPLORE_PLAN.words, notes: "",
      count: DEFAULT_EXPLORE_PLAN.count, mode: "legacy" } : null;
  }
  const place = boundedText(input.place, 140);
  const notes = boundedText(input.notes, 650);
  const categories = readCategories(input.categories);
  if (place === undefined || notes === undefined || !categories || !validScriptLength(input.words)) return null;
  const planned = { ...context, place, notes, categories, words: input.words };

  if (input.mode === "manuscripts") {
    const stops = readAuthoredStops(input.stops);
    if (!stops || !validInteger(input.offset, 0, stops.length - 1)) return null;
    return { ...planned, mode: "manuscripts", stops, offset: input.offset };
  }
  if (input.mode === "route") {
    if (!place || !validInteger(input.count, 1, MAX_SUGGESTED_STOPS)) return null;
    if (input.knownStops === undefined) return { ...planned, mode: "route", count: input.count };
    const knownStops = readKnownStops(input.knownStops);
    return knownStops ? { ...planned, mode: "route", count: input.count, knownStops } : null;
  }
  if (input.mode === "stop") {
    const stopTitle = boundedText(input.stopTitle, POST_FIELDS.title);
    const focus = boundedText(input.focus, 650);
    if (!stopTitle || focus === undefined) return null;
    if (input.stopLocation === undefined) return { ...planned, mode: "stop", stopTitle, focus };
    const stopLocation = boundedText(input.stopLocation, MAX_STOP_LOCATION);
    return stopLocation === undefined ? null : { ...planned, mode: "stop", stopTitle, focus, stopLocation };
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

export function readRouteSuggestions(value: unknown, count: number, knownStops: string[]): GeneratedStop[] | null {
  const { stops } = record(value);
  if (!Array.isArray(stops) || stops.length > count) return null;
  const parsed = readGeneratedStops(value, stops.length);
  if (!parsed) return null;
  const byName = new Map<string, GeneratedStop>();
  for (const item of parsed) {
    const key = stopNameKey(item.title);
    if (!byName.has(key)) byName.set(key, item);
  }
  if (!knownStops.length) return [...byName.values()];
  return knownStops.flatMap(title => {
    const item = byName.get(stopNameKey(title));
    return item ? [{ ...item, title }] : [];
  });
}

export function readExploreGenerationResult(value: unknown, input: ExploreGeneration) {
  if (input.mode === "manuscripts") return readManuscripts(value, input.stops.slice(input.offset, input.offset + MANUSCRIPT_BATCH));
  if (input.mode === "route" && input.knownStops !== undefined) {
    return readRouteSuggestions(value, input.count, input.knownStops);
  }
  const stops = readGeneratedStops(value, input.mode === "stop" ? 1 : input.count);
  if (stops && input.mode === "stop" && input.stopLocation !== undefined) {
    if (stopNameKey(stops[0].title) !== stopNameKey(input.stopTitle)) return null;
    return [{ ...stops[0], title: input.stopTitle }];
  }
  return stops;
}
