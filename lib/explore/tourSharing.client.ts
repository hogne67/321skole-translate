import { auth } from "@/lib/firebase";
import type { TourSummary } from "./cloudTours";
import { tourShareFragment, type TourShare } from "./tourSharing";

export type { TourShare };

export function tourShareUrl(token: string, locale: string, stopId?: string) {
  // Fragments stay out of the page request, referrers and ordinary request logs.
  return new URL(`/${locale}/tur#${tourShareFragment(token, stopId)}`, window.location.origin).href;
}

async function request(uid: string, method: string, params: Record<string, string>, signal?: AbortSignal) {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || user.uid !== uid) throw new Error("forbidden");
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw new Error("forbidden");
  const response = await fetch("/api/explore/sharing?" + new URLSearchParams(params), {
    method, signal, cache: "no-store", headers: { Authorization: "Bearer " + token },
  });
  const data = await response.json() as { error?: string; share: TourShare | null };
  if (auth.currentUser !== user) throw new Error("forbidden");
  if (!response.ok) throw new Error(data.error || "unavailable");
  return data.share;
}

export function getTourShare(uid: string, source: string, signal?: AbortSignal) {
  return request(uid, "GET", { source }, signal);
}

export async function publishTourShare(uid: string, tour: TourSummary, previous: TourShare | null) {
  const share = await request(uid, "POST", {
    source: tour.id, revision: tour.revision, previous: previous?.revision ?? "new",
  });
  if (!share) throw new Error("unavailable");
  return share;
}

export async function stopTourShare(uid: string, source: string, previous: TourShare) {
  await request(uid, "DELETE", { source, previous: previous.revision });
}
