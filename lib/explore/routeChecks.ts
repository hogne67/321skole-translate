import type { Guide } from "./guide";
import { rebusIssue } from "./rebusGame";
import { canReview, reviewKey, type Reviews } from "./reviews";
import { completeTask, localizedTask, stopTasks } from "./tasks";
import type { routeMapChecks } from "./routeMapChecks";

type StopTab = "map" | "script" | "translations" | "tasks" | "images";
export type CheckTarget =
  | { tab: "languages" | "translations" | "ending"; id?: never; language: string }
  | { tab: "map"; id?: never; waypointId?: string; language: string }
  | { tab: StopTab; id: string; waypointId?: never; language: string };

export type CheckReason =
  | "routeTitle" | "emptyStop" | "stopTitle" | "position" | "recalculate" | "missed" | "missedWaypoint" | "overlap"
  | "coverTranslation" | "missingTranslation" | "partialTranslation" | "outdated"
  | "unfinishedTask" | "originalTask" | "unfinishedRebus";

export type Finding = { reason: CheckReason; links: CheckTarget[] };

export function routeChecks(guide: Guide, language: string, reviews: Reviews, map: ReturnType<typeof routeMapChecks>) {
  const source = guide.language;
  const translated = language !== source;
  const findings: Finding[] = [];
  const grouped = new Map<CheckReason, CheckTarget[]>();
  const withoutAudio: CheckTarget[] = [];
  const withoutImages: CheckTarget[] = [];
  let tasks = 0;
  let finished = 0;
  let positions = 0;
  function note(reason: CheckReason, target: CheckTarget) {
    const links = grouped.get(reason);
    if (links) links.push(target);
    else grouped.set(reason, [target]);
  }

  if (!guide.title.trim()) note("routeTitle", { tab: "languages", language: source });
  if (rebusIssue(guide)) note("unfinishedRebus", { tab: "ending", language: source });
  if (guide.walkingRoute?.length === 0) note("recalculate", { tab: "map", language: source });
  const heading = guide.translations?.[language];
  if (translated && (!heading?.title.trim() || (guide.description.trim() && !heading.description.trim()))) {
    note("coverTranslation", { tab: "translations", language });
  }

  for (const stop of guide.stops) {
    const id = stop.id;
    const original = { id, tab: "script", language: source } as const;
    const version = { id, tab: "translations", language } as const;
    const content = translated ? stop.translations?.[language] : stop;
    if (stop.point) positions++;
    else note("position", { id, tab: "map", language });
    if (!stop.title.trim()) note("stopTitle", original);
    // A media-only stop can be used in the library. Spaces requires text or a task.
    if (!stop.text.trim() && !stop.clue.trim() && !stop.tasks?.length) note("emptyStop", original);
    if (!stop.image && !stop.gallery?.length) withoutImages.push({ id, tab: "images", language });
    if (!content?.audio) withoutAudio.push(translated ? version : original);
    if (translated) {
      if (!content) note("missingTranslation", version);
      else if (!canReview(stop, language)) note("partialTranslation", version);
      else if (reviews[reviewKey(stop, language)] === "changed") note("outdated", version);
    }

    const items = stopTasks(stop);
    tasks += items.length;
    const completed = items.filter(completeTask);
    finished += completed.length;
    if (completed.length < items.length) note("unfinishedTask", { id, tab: "tasks", language: source });
    if (translated && completed.some(item => localizedTask(item, language, source).language === source)) {
      note("originalTask", { id, tab: "tasks", language });
    }
  }
  for (const id of map.missed) note("missed", { id, tab: "map", language });
  for (const waypointId of map.missedWaypoints) note("missedWaypoint", { waypointId, tab: "map", language });
  for (const [reason, links] of grouped) findings.push({ reason, links });
  for (const pair of map.overlaps) {
    findings.push({ reason: "overlap", links: pair.map(id => ({ id, tab: "map", language })) });
  }

  return { positions, tasks, finished, findings, withoutAudio, withoutImages };
}
