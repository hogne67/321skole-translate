import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import type { Guide } from "./guide";

export const exploreMediaKinds = ["image", "audio"] as const;
export type ExploreMediaKind = (typeof exploreMediaKinds)[number];
export type ExploreMediaOptions = Record<ExploreMediaKind, boolean>;

// The leading underscore cannot occur in a stop ID.
export const COVER_SEGMENT = "_cover";
export const REBUS_SEGMENT = "_rebus";

// Guide stop IDs exclude underscores, so translated audio has a distinct segment.
export function exploreMediaSegment(stopId: string, language?: string) {
  return language ? `${stopId}_${language}` : stopId;
}

export function exploreGallerySegment(stopId: string, imageId: string) {
  return exploreMediaSegment(stopId, `image-${imageId}`);
}

export function exploreMediaReference(guide: Guide | undefined, segment: string, kind: ExploreMediaKind) {
  if (segment === COVER_SEGMENT) return kind === "image" ? guide?.coverImage : undefined;
  if (segment === REBUS_SEGMENT) return kind === "image" ? guide?.rebus?.image : undefined;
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
  const files = guide?.stops.flatMap(stop => {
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
  for (const [segmentId, url] of [[COVER_SEGMENT, guide?.coverImage], [REBUS_SEGMENT, guide?.rebus?.image]] as const) {
    const id = url && privateSpaceFileUrlId(url);
    if (id && url) files.push({ id, url, kind: "image", segmentId });
  }
  return files;
}
