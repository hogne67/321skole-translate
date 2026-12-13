import { privateSpaceFileUrlId } from "@/lib/spaceFiles";

export const GUIDE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const MAX_STOPS = 20;
export const MAX_GUIDE_FILE = 24 * 1024 * 1024;
export const MAX_IMAGE = 4 * 1024 * 1024;
export const MAX_AUDIO = 8 * 1024 * 1024;
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp";
export const AUDIO_TYPES = "audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/ogg,audio/webm";

export type Point = { lat: number; lng: number };
export type GuideStop = {
  id: string;
  title: string;
  text: string;
  point: Point | null;
  image: string;
  imageAlt: string;
  audio: string;
  clue: string;
  answer: string;
};
export type Guide = {
  version: 1;
  title: string;
  description: string;
  language: string;
  level: (typeof GUIDE_LEVELS)[number];
  stops: GuideStop[];
};

export function emptyStop(id: string): GuideStop {
  return { id, title: "", text: "", point: null, image: "", imageAlt: "", audio: "", clue: "", answer: "" };
}

export function emptyGuide(language: string): Guide {
  return { version: 1, title: "", description: "", language, level: "A2", stops: [emptyStop("start")] };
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

function media(value: unknown, types: string, maxBytes: number, privateOnly: boolean) {
  const source = field(value, Math.ceil(maxBytes / 3) * 4 + 50);
  if (!source) return "";
  if (privateOnly) {
    if (!privateSpaceFileUrlId(source)) throw new Error("guide_media");
    return source;
  }
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(source);
  if (!match || !types.split(",").includes(match[1]) || match[2].length % 4) throw new Error("Invalid guide media");
  const padding = match[2].endsWith("==") ? 2 : Number(match[2].endsWith("="));
  if (match[2].length / 4 * 3 - padding > maxBytes) throw new Error("Guide media is too large");
  return source;
}

export function decodeGuide(json: string, privateMediaOnly = false): Guide {
  if (json.length > MAX_GUIDE_FILE) throw new Error("Guide is too large");
  const raw = record(JSON.parse(json));
  const level = GUIDE_LEVELS.find((candidate) => candidate === raw.level);
  const language = field(raw.language, 24);
  if (raw.version !== 1 || !level || !/^[a-z]{2,3}(-[a-zA-Z0-9]{2,8}){0,2}$/.test(language)
    || !Array.isArray(raw.stops) || raw.stops.length < 1 || raw.stops.length > MAX_STOPS) {
    throw new Error("Unsupported guide");
  }
  const seen = new Set<string>();
  const stops = raw.stops.map((input: unknown): GuideStop => {
    const stop = record(input);
    const id = field(stop.id, 64);
    if (!/^[a-z0-9-]+$/i.test(id) || seen.has(id)) throw new Error("Invalid stop identifier");
    seen.add(id);
    let point = null;
    if (stop.point !== null) {
      const coords = record(stop.point);
      point = typeof coords.lat === "number" && typeof coords.lng === "number"
        ? checkedPoint(coords.lat, coords.lng) : null;
      if (!point) throw new Error("Invalid stop coordinates");
    }
    return {
      id, point, title: field(stop.title, 120), text: field(stop.text, 4000),
      image: media(stop.image, IMAGE_TYPES, MAX_IMAGE, privateMediaOnly), imageAlt: field(stop.imageAlt, 250),
      audio: media(stop.audio, AUDIO_TYPES, MAX_AUDIO, privateMediaOnly),
      clue: field(stop.clue, 600), answer: field(stop.answer, 300),
    };
  });
  return { version: 1, title: field(raw.title, 120), description: field(raw.description, 1000), language, level, stops };
}

export function encodeGuide(guide: Guide) {
  const json = JSON.stringify(guide);
  if (new TextEncoder().encode(json).byteLength > MAX_GUIDE_FILE) throw new Error("Guide is too large");
  decodeGuide(json);
  return json;
}
