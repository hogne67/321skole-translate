import { DEFAULT_EXPLORE_PLAN } from "./generation";
import { completeTask } from "./tasks";
import { rebusIssue } from "./rebusGame";
import type { TourDocument, TourSummary } from "./cloudTours";

export type Placement = "keep" | "local";
export type LibraryTour = Pick<TourSummary, "id" | "revision" | "updatedAt" | "title" | "language" | "level" | "stops"> & {
  description: string;
  coverImage?: string;
  mine: boolean;
};
export type LibraryPage = { items: LibraryTour[]; next: string | null };

// Categories describe the route. Planning notes and review history belong to the teacher.
export function publicationDocument(source: TourDocument): TourDocument {
  const { guide } = source;
  const unfinished = guide.stops.some(stop => !stop.title.trim()
    || !(stop.text.trim() || stop.audio || stop.image || stop.gallery?.length || stop.clue.trim() || stop.tasks?.length)
    || stop.tasks?.some(task => !completeTask(task)));
  if (!guide.title.trim() || unfinished || rebusIssue(guide)) throw new Error("incomplete");
  return { guide, languages: source.languages, plan: { ...DEFAULT_EXPLORE_PLAN, categories: source.plan.categories }, reviews: {} };
}

export function placeLibraryCopy(document: TourDocument, placement: Placement): TourDocument {
  if (placement === "keep") return document;
  const stops = document.guide.stops.map(stop => {
    const local = { ...stop, point: null };
    delete local.arrivalPolygon;
    delete local.radiusMeters;
    return local;
  });
  const guide = { ...document.guide, stops };
  delete guide.walkingRoute;
  delete guide.waypoints;
  return { ...document, guide };
}
