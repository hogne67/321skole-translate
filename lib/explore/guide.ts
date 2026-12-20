import { readTasks, type StopTask } from "./tasks";
import { readRebus, type Rebus } from "./rebus";
import { readWalkingRoute } from "./walkingRoute";
import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import { MAX_ZONE_CORNERS, validArrivalPolygon } from "./arrivalPolygon";
import { guideLanguage, HEADING_FIELDS, POST_FIELDS, readLocalizedFields, type GuideHeading, type LocalizedPost } from "./localization";

export const GUIDE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const MAX_STOPS = 20;
export const WAYPOINT_KINDS = ["crossing", "underpass", "overpass", "bus", "info"] as const;
export const MAX_WAYPOINTS = 40;
export const MAX_WAYPOINT_NOTE = 180;
export const DEFAULT_STOP_RADIUS = 30;
export const MIN_STOP_RADIUS = 5;
export const MAX_STOP_RADIUS = 200;
export const MAX_GUIDE_FILE = 24 * 1024 * 1024;
// One catalogue page includes up to 24 covers. Keep their combined size bounded.
export const MAX_COVER_IMAGE = 48 * 1024;
export const MAX_IMAGE = 4 * 1024 * 1024;
export const MAX_STOP_IMAGES = 5;
export const PRIMARY_IMAGE_ID = "primary";
export const MAX_AUDIO = 8 * 1024 * 1024;
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";
export const AUDIO_TYPES = "audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/ogg,audio/webm";

export type Point = { lat: number; lng: number };
export type WaypointKind = (typeof WAYPOINT_KINDS)[number];
export type GuideWaypoint = {
  id: string;
  kind: WaypointKind;
  point: Point;
  radiusMeters: number;
  note: string;
};
export type GuideImage = { id: string; source: string; alt: string };
export type GuideStop = {
  id: string;
  title: string;
  text: string;
  point: Point | null;
  radiusMeters?: number;
  arrivalPolygon?: Point[];
  image: string;
  imageAlt: string;
  gallery?: GuideImage[];
  // The original image keeps its file reference and translated description when moved.
  imagePosition?: number;
  audio: string;
  tasks?: StopTask[];
  clue: string;
  answer: string;
  generatedAudio?: true;
  translations?: Record<string, LocalizedPost>;
};
export type Guide = {
  version: 1;
  title: string;
  description: string;
  language: string;
  level: (typeof GUIDE_LEVELS)[number];
  stops: GuideStop[];
  // Map notices are independent of stop order and never define a walking leg.
  waypoints?: GuideWaypoint[];
  showRouteLine?: true;
  // Polyline6 per consecutive pair. An empty array means recalculation is needed.
  walkingRoute?: string[];
  coverImage?: string;
  rebus?: Rebus;
  translations?: Record<string, GuideHeading>;
};

export function emptyStop(id: string): GuideStop {
  return { id, title: "", text: "", point: null, image: "", imageAlt: "", audio: "", clue: "", answer: "" };
}

export function emptyGuide(language: string): Guide {
  return { version: 1, title: "", description: "", language, level: "A2", stops: [emptyStop("start")] };
}

/** Destination is the final zero-based position, also for moves down the list. */
export function moveGuideStop(guide: Guide, id: string, destination: number): Guide {
  const source = guide.stops.findIndex(stop => stop.id === id);
  if (source < 0 || !Number.isInteger(destination) || destination < 0 || destination >= guide.stops.length || source === destination) {
    return guide;
  }
  const stops = guide.stops.slice();
  const [moved] = stops.splice(source, 1);
  stops.splice(destination, 0, moved);
  return { ...guide, stops };
}

export function orderedStopImages(stop: GuideStop, primaryAlt = stop.imageAlt): GuideImage[] {
  const images = [...(stop.gallery ?? [])];
  if (stop.image) {
    images.splice(stop.imagePosition ?? 0, 0, { id: PRIMARY_IMAGE_ID, source: stop.image, alt: primaryAlt });
  }
  return images;
}

export function checkedPoint(lat: number, lng: number): Point | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return null;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid guide");
  return value as Record<string, unknown>;
}

function field(value: unknown, max: number) {
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid guide field");
  return value;
}

function readPinId(value: unknown, seen: Set<string>, label: string) {
  const id = field(value, 64);
  if (!/^[a-z0-9-]+$/i.test(id) || seen.has(id)) throw new Error("Invalid " + label + " identifier");
  seen.add(id);
  return id;
}

function readPoint(value: unknown, label: string) {
  const coords = record(value);
  const point = typeof coords.lat === "number" && typeof coords.lng === "number"
    ? checkedPoint(coords.lat, coords.lng) : null;
  if (!point) throw new Error("Invalid " + label + " coordinates");
  return point;
}

function validRadius(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= MIN_STOP_RADIUS && value <= MAX_STOP_RADIUS;
}

function readWaypoints(input: unknown, seen: Set<string>): GuideWaypoint[] {
  if (input === undefined) return [];
  if (!Array.isArray(input) || input.length > MAX_WAYPOINTS) throw new Error("Invalid waypoints");
  return input.map(value => {
    const item = record(value);
    const id = readPinId(item.id, seen, "waypoint");
    const kind = WAYPOINT_KINDS.find(candidate => candidate === item.kind);
    if (!kind || !validRadius(item.radiusMeters)) throw new Error("Invalid waypoint");
    return {
      id, kind, point: readPoint(item.point, "waypoint"), radiusMeters: item.radiusMeters,
      note: field(item.note, MAX_WAYPOINT_NOTE),
    };
  });
}

function media(value: unknown, types: string, maxBytes: number, mode: boolean | "mixed") {
  const source = field(value, Math.ceil(maxBytes / 3) * 4 + 50);
  if (!source) return "";
  if (mode && privateSpaceFileUrlId(source)) return source;
  if (mode === true) throw new Error("guide_media");
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(source);
  if (!match || !types.split(",").includes(match[1]) || match[2].length % 4) throw new Error("Invalid guide media");
  const padding = match[2].endsWith("==") ? 2 : Number(match[2].endsWith("="));
  if (match[2].length / 4 * 3 - padding > maxBytes) throw new Error("Guide media is too large");
  return source;
}

function readGallery(input: unknown, hasPrimary: boolean, mode: boolean | "mixed"): GuideImage[] {
  if (input === undefined) return [];
  if (!Array.isArray(input) || input.length > MAX_STOP_IMAGES - Number(hasPrimary)) {
    throw new Error("Invalid stop gallery");
  }
  const seen = new Set<string>();
  return input.map(value => {
    const item = record(value);
    const id = field(item.id, 36);
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) || seen.has(id)) {
      throw new Error("Invalid image identifier");
    }
    seen.add(id);
    const source = media(item.source, IMAGE_TYPES, MAX_IMAGE, mode);
    if (!source) throw new Error("Missing gallery image");
    return { id, source, alt: field(item.alt, POST_FIELDS.imageAlt) };
  });
}

export function decodeGuide(json: string, mediaMode: boolean | "mixed" = false): Guide {
  if (json.length > MAX_GUIDE_FILE) throw new Error("Guide is too large");
  const raw = record(JSON.parse(json));
  const level = GUIDE_LEVELS.find((candidate) => candidate === raw.level);
  const language = field(raw.language, 24);
  if (raw.version !== 1 || !level || !/^[a-z]{2,3}(-[a-zA-Z0-9]{2,8}){0,2}$/.test(language)
    || !Array.isArray(raw.stops) || raw.stops.length < 1 || raw.stops.length > MAX_STOPS) {
    throw new Error("Unsupported guide");
  }
  if (raw.showRouteLine !== undefined && typeof raw.showRouteLine !== "boolean") {
    throw new Error("Invalid route line setting");
  }
  const translations = Object.fromEntries(Object.entries(raw.translations === undefined ? {} : record(raw.translations))
    .map(([code, value]) => {
      if (code === language || !guideLanguage(code)) throw new Error("Invalid translation language");
      return [code, readLocalizedFields(HEADING_FIELDS, value)];
    }));
  const seen = new Set<string>();
  const stops = raw.stops.map((input: unknown): GuideStop => {
    const stop = record(input);
    const id = readPinId(stop.id, seen, "stop");
    const point = stop.point === null ? null : readPoint(stop.point, "stop");
    const radius = stop.radiusMeters;
    if (radius !== undefined && !validRadius(radius)) throw new Error("Invalid stop radius");
    let arrivalPolygon: Point[] | undefined;
    if (stop.arrivalPolygon !== undefined) {
      if (!point || !Array.isArray(stop.arrivalPolygon) || stop.arrivalPolygon.length > MAX_ZONE_CORNERS) {
        throw new Error("Invalid arrival polygon");
      }
      arrivalPolygon = stop.arrivalPolygon.map(vertex => readPoint(vertex, "polygon"));
      if (!validArrivalPolygon(arrivalPolygon)) throw new Error("Invalid arrival polygon");
    }
    const readAudio = (item: Record<string, unknown>) => {
      const audio = media(item.audio, AUDIO_TYPES, MAX_AUDIO, mediaMode);
      return { audio, ...(audio && item.generatedAudio === true ? { generatedAudio: true as const } : {}) };
    };
    const variants = Object.fromEntries(Object.entries(stop.translations === undefined ? {} : record(stop.translations))
      .map(([code, value]) => {
        if (!Object.hasOwn(translations, code)) throw new Error("Missing guide translation");
        return [code, { ...readLocalizedFields(POST_FIELDS, value), ...readAudio(record(value)) }];
      }));
    const tasks = readTasks(stop.tasks, translations);
    if (tasks.length && (stop.clue || stop.answer || Object.values(variants).some(item => item.clue || item.answer))) {
      throw new Error("Conflicting stop tasks");
    }
    const image = media(stop.image, IMAGE_TYPES, MAX_IMAGE, mediaMode);
    const gallery = readGallery(stop.gallery, Boolean(image), mediaMode);
    const imagePosition = stop.imagePosition;
    if (imagePosition !== undefined && (!image || typeof imagePosition !== "number" || !Number.isInteger(imagePosition)
      || imagePosition < 0 || imagePosition > gallery.length)) throw new Error("Invalid image position");
    return {
      id, point, ...(radius === undefined ? {} : { radiusMeters: radius }), ...(arrivalPolygon ? { arrivalPolygon } : {}),
      ...readLocalizedFields(POST_FIELDS, stop), ...(tasks.length ? { tasks } : {}),
      image, ...(gallery.length ? { gallery } : {}), ...(imagePosition ? { imagePosition } : {}), ...readAudio(stop),
      ...(Object.keys(variants).length ? { translations: variants } : {}),
    };
  });
  const waypoints = readWaypoints(raw.waypoints, seen);
  const readCover = (value: unknown) => media(value, IMAGE_TYPES, MAX_COVER_IMAGE, mediaMode);
  const cover = raw.coverImage === undefined ? "" : readCover(raw.coverImage);
  if (raw.walkingRoute !== undefined && raw.showRouteLine !== true) throw new Error("Invalid walking route setting");
  return {
    ...(cover ? { coverImage: cover } : {}),
    ...(raw.rebus === undefined ? {} : { rebus: readRebus(raw.rebus, stops, readCover) }),
    version: 1, ...readLocalizedFields(HEADING_FIELDS, raw), language, level, stops,
    ...(waypoints.length ? { waypoints } : {}),
    ...(raw.showRouteLine === true ? { showRouteLine: true } : {}),
    ...(raw.walkingRoute === undefined ? {} : { walkingRoute: readWalkingRoute(raw.walkingRoute, stops.map(stop => stop.point)) }),
    ...(Object.keys(translations).length ? { translations } : {}),
  };
}

export function encodeGuide(guide: Guide) {
  const json = JSON.stringify(Array.isArray(guide.waypoints) && !guide.waypoints.length
    ? { ...guide, waypoints: undefined } : guide);
  if (new TextEncoder().encode(json).byteLength > MAX_GUIDE_FILE) throw new Error("Guide is too large");
  decodeGuide(json);
  return json;
}
