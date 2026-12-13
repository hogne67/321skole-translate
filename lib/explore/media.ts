import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import type { Guide } from "./guide";

export const exploreMediaKinds = ["image", "audio"] as const;
export type ExploreMediaKind = (typeof exploreMediaKinds)[number];
export type ExploreMediaOptions = Record<ExploreMediaKind, boolean>;

export function guideMedia(guide: Guide | undefined) {
  return guide?.stops.flatMap(stop => exploreMediaKinds.flatMap(kind => {
    const url = stop[kind];
    const id = privateSpaceFileUrlId(url);
    return id ? [{ id, url, kind, stopId: stop.id }] : [];
  })) ?? [];
}
