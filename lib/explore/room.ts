import { decodeGuide, type Guide } from "./guide";

export type ExploreActivity = {
  id: string;
  title: string;
  instructions: string;
  example: Guide | null;
};
export type ExploreStatus = "draft" | "submitted" | "shared";
export type ExploreSubmission = { guide: Guide; status: ExploreStatus; revision: number };
export type ExploreSummary = {
  id: string; title: string; status: Exclude<ExploreStatus, "draft">; displayName?: string;
};
export type ExploreRoom = {
  role: "teacher" | "student";
  title: string;
  readOnly: boolean;
  activities: Pick<ExploreActivity, "id" | "title">[];
};
export type ExploreTask = Omit<ExploreRoom, "activities"> & {
  activity: ExploreActivity;
  own: ExploreSubmission | null;
  visible: ExploreSummary[];
  review: ExploreSubmission | null;
};
export type ExploreReviewAction = "return" | "share" | "unshare";

export function readRoomGuide(value: unknown, complete: boolean): Guide {
  const guide = decodeGuide(JSON.stringify(value));
  if (guide.stops.some(({ image, imageAlt, audio }) => image || imageAlt || audio)) throw new Error("guide_media");
  if (complete && (!guide.title.trim() || guide.stops.some(({ title, text, clue }) => !title.trim() || !(text.trim() || clue.trim())))) {
    throw new Error("guide_incomplete");
  }
  return guide;
}

export function reviewStatus(status: ExploreStatus, action: ExploreReviewAction): ExploreStatus | null {
  if (status === "submitted" && action === "share") return "shared";
  if (status === "submitted" && action === "return") return "draft";
  if (status === "shared" && action === "unshare") return "submitted";
  return null;
}
