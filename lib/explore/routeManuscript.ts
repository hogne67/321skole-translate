import { MAX_STOPS, type GuideStop } from "./guide";
import { POST_FIELDS } from "./localization";
import { blankTaskText, DEFAULT_RESPONSE, MAX_TASKS, stopTasks, withTasks } from "./tasks";

export const FACT_LIMIT = 650;
export const MANUSCRIPT_BATCH = 4;
export const DRAFT_KINDS = ["observe", "write", "draw", "discuss"] as const;
type DraftKind = typeof DRAFT_KINDS[number];
export type AuthoredStop = { id: string; title: string; facts: string };
export type ManuscriptDraft = { id: string; text: string; kind: DraftKind; task: string };
export type ReviewItem = ManuscriptDraft & { useText: boolean; useTask: boolean };
export type RouteReview = { key: string; items: ReviewItem[] };

export function readAuthoredStops(value: unknown): AuthoredStop[] | null {
  if (!Array.isArray(value) || !value.length || value.length > MAX_STOPS) return null;
  const ids = new Set<string>();
  const stops: AuthoredStop[] = [];
  for (const item of value) {
    if (!item || typeof item.id !== "string" || !/^[a-z0-9-]{1,64}$/i.test(item.id) || ids.has(item.id)
      || typeof item.title !== "string" || !item.title.trim() || item.title.length > POST_FIELDS.title
      || typeof item.facts !== "string" || item.facts.length > FACT_LIMIT) return null;
    ids.add(item.id);
    stops.push({ id: item.id, title: item.title.trim(), facts: item.facts.trim() });
  }
  return stops;
}

export function readManuscripts(value: unknown, expected: AuthoredStop[]): ManuscriptDraft[] | null {
  const stops = value && typeof value === "object" && "stops" in value ? value.stops : null;
  if (!Array.isArray(stops) || stops.length !== expected.length) return null;
  const drafts = new Map<string, ManuscriptDraft>();
  for (const item of stops) {
    if (!item || typeof item.id !== "string" || typeof item.text !== "string" || !item.text.trim()
      || item.text.length > POST_FIELDS.text || !DRAFT_KINDS.includes(item.kind)
      || typeof item.task !== "string" || !item.task.trim() || item.task.length > POST_FIELDS.clue) return null;
    drafts.set(item.id, { id: item.id, text: item.text.trim(), kind: item.kind, task: item.task.trim() });
  }
  if (!expected.every(stop => drafts.has(stop.id))) return null;
  return expected.map(stop => drafts.get(stop.id)!);
}

export function applyReviewedDraft(stop: GuideStop, item: ReviewItem): GuideStop {
  if (stop.id !== item.id) return stop;
  let next = stop;
  if (item.useText && item.text.trim() && stop.text !== item.text.trim()) {
    next = { ...stop, text: item.text.trim() };
    if (next.generatedAudio) { next.audio = ""; delete next.generatedAudio; }
  }
  if (!item.useTask || !item.task.trim()) return next;
  const tasks = stopTasks(next);
  if (tasks.length >= MAX_TASKS || tasks.some(task => task.kind === item.kind && task.prompt.trim() === item.task.trim())) return next;
  return withTasks(next, [...tasks, { ...blankTaskText(), id: crypto.randomUUID(), kind: item.kind,
    response: DEFAULT_RESPONSE[item.kind], prompt: item.task.trim() }]);
}
