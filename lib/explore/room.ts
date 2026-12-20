import { completeTask } from "./tasks";
import { rebusIssue } from "./rebusGame";
import { decodeGuide, type Guide } from "./guide";
import type { ExploreMediaOptions } from "./media";

export type ExploreDestination = { id: string; title: string };
export type ExploreMode = "walk" | "build";

export type ExploreActivity = {
  id: string;
  mode: ExploreMode;
  title: string;
  instructions: string;
  example: Guide | null;
  media: ExploreMediaOptions;
};
export type ExploreStatus = "draft" | "submitted" | "shared";
export type ExploreSubmission = { guide: Guide; status: ExploreStatus; revision: number };
export type ExploreSummary = { id: string; displayName?: string } & (
  { status: "draft" } | { status: Exclude<ExploreStatus, "draft">; title: string }
);
export type ExploreRoom = {
  role: "teacher" | "student";
  title: string;
  readOnly: boolean;
  activities: ExploreActivityChoice[];
};
export type ExploreActivityChoice = Pick<ExploreActivity, "id" | "title" | "mode"> & {
  createdAtMs: number;
  instructions?: string;
  example?: { title: string | null; revision: number };
};
export type ExploreTask = Omit<ExploreRoom, "activities"> & {
  exampleWriteId?: string;
  exampleRevision?: number;
  activity: ExploreActivity;
  own: ExploreSubmission | null;
  ownId: string | null;
  visible: ExploreSummary[];
  review: ExploreSubmission | null;
};
export type ExploreReviewAction = "return" | "share" | "unshare";

export function readRoomGuide(value: unknown, complete: boolean, media: "private" | "inline" | "mixed" = "private", mode: ExploreMode = "build"): Guide {
  const guide = decodeGuide(JSON.stringify(value), media === "mixed" ? media : media === "private");
  if (complete && (!guide.title.trim() || rebusIssue(guide) || guide.stops.some(({ title, text, clue, tasks, audio, image, gallery }) =>
    !title.trim() || !(text.trim() || clue.trim() || tasks?.length || (mode === "walk" && (audio || image || gallery?.length)))
      || tasks?.some(task => !completeTask(task))))) {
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
