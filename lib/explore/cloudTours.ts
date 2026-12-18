import { decodeGuide, MAX_GUIDE_FILE, type Guide } from "./guide";
import { guideLanguage } from "./localization";
import { restoreExplorePlan, type ExplorePlan } from "./generation";
import { reconcileReviews, type Reviews } from "./reviews";

// The envelope is private to the editor. Tour exports and Spaces still use Guide.
export type TourDocument = { guide: Guide; languages: string[]; plan: ExplorePlan; reviews: Reviews };
export type TourSummary = {
  id: string; revision: string; updatedAt: number; title: string; stops: number;
  language: string; level: Guide["level"]; bytes: number;
};
export type SavedTour = TourDocument & { summary: TourSummary };

// Stay below the request and response limits even for tours with several tracks.
export const PART_BYTES = 3 * 1024 * 1024;
export const MAX_TOUR_BYTES = MAX_GUIDE_FILE + 128 * 1024;
export const validTourId = (id: string) => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
export const partCount = (size: number) => Math.ceil(size / PART_BYTES);

export function readTour(bytes: Uint8Array): TourDocument {
  if (bytes.length > MAX_TOUR_BYTES) throw new Error("too_large");
  const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  if (!data?.guide || !Array.isArray(data.languages)) throw new Error("invalid_tour");
  const json = JSON.stringify(data.guide);
  if (new TextEncoder().encode(json).byteLength > MAX_GUIDE_FILE) throw new Error("too_large");
  const guide = decodeGuide(json);
  const languages = [...new Set<string>(data.languages)].filter(code =>
    typeof code === "string" && code !== guide.language && guideLanguage(code));
  return { guide, languages, plan: restoreExplorePlan(data.plan), reviews: reconcileReviews(guide, guide, data.reviews ?? {}) };
}
