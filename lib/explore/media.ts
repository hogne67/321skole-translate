import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import type { Guide } from "./guide";

export const exploreMediaKinds = ["image", "audio"] as const;
export type ExploreMediaKind = (typeof exploreMediaKinds)[number];
export type ExploreMediaOptions = Record<ExploreMediaKind, boolean>;

// Guide stop IDs exclude underscores, so translated audio has a distinct segment.
export function exploreMediaSegment(stopId: string, language?: string) {
  return language ? `${stopId}_${language}` : stopId;
}

export function exploreGallerySegment(stopId: string, imageId: string) {
  return exploreMediaSegment(stopId, `image-${imageId}`);
}

export function exploreMediaReference(guide: Guide | undefined, segment: string, kind: ExploreMediaKind) {
  const [stopId, language] = segment.split("_", 2);
  const stop = guide?.stops.find(item => item.id === stopId);
  if (segment !== exploreMediaSegment(stopId, language)) return undefined;
  if (!language) return stop?.[kind];
  if (kind === "image") {
    return stop?.gallery?.find(image => exploreGallerySegment(stopId, image.id) === segment)?.source;
  }
  if (stop?.translations && Object.hasOwn(stop.translations, language)) {
    return stop.translations[language].audio;
  }
  return undefined;
}

export function guideMedia(guide: Guide | undefined) {
  return guide?.stops.flatMap(stop => {
    const files = exploreMediaKinds.map(kind => ({ url: stop[kind], kind, segmentId: stop.id }));
    for (const [language, translation] of Object.entries(stop.translations ?? {})) {
      files.push({ url: translation.audio, kind: "audio", segmentId: exploreMediaSegment(stop.id, language) });
    }
    for (const image of stop.gallery ?? []) {
      files.push({ url: image.source, kind: "image", segmentId: exploreGallerySegment(stop.id, image.id) });
    }
    return files.flatMap(file => {
      const id = privateSpaceFileUrlId(file.url);
      return id ? [{ ...file, id }] : [];
    });
  }) ?? [];
}
