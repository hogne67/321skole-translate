import { speechHeaders } from "@/lib/audio/headers.client";
import { auth } from "@/lib/firebase";
import type { Guide } from "./guide";
import { withExploreUploads } from "./media.client";
import type { ExploreTask } from "./room";

export async function attachExploreExample(spaceId: string, activityId: string, example: Guide, revision: number, replace: boolean) {
  const api = `/api/explore/spaces/${encodeURIComponent(spaceId)}`;
  const user = auth.currentUser;
  if (!user) throw new Error("unauthenticated");
  const writeId = crypto.randomUUID();
  try {
    return await withExploreUploads(example, { spaceId, activityId, exampleRevision: revision }, guide =>
      roomRequest<{ id: string }>(api, undefined, { action: "set_example", activityId, example: guide, revision, replace, writeId }));
  } catch (error) {
    if (auth.currentUser === user) {
      const current = await roomRequest<ExploreTask>(`${api}?activity=${encodeURIComponent(activityId)}`).catch(() => null);
      if (current?.role === "teacher" && auth.currentUser === user) {
        if (current.exampleWriteId === writeId) return { id: activityId };
        if (current.readOnly) throw new Error("room_closed");
        if (current.exampleRevision !== revision) throw new Error("revision_conflict");
      }
    }
    throw error;
  }
}

export async function roomRequest<T>(url: string, signal?: AbortSignal, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    headers: await speechHeaders(),
    cache: "no-store",
    signal,
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "unavailable");
  return data as T;
}

export async function createExploreAssignment(spaceId: string, activityId: string, example: Guide | null, details: {
  title: string; instructions: string; allowImage: boolean; allowAudio: boolean;
}) {
  const api = `/api/explore/spaces/${encodeURIComponent(spaceId)}`;
  const user = auth.currentUser;
  if (!user) throw new Error("unauthenticated");

  async function create(guide: Guide | null) {
    if (auth.currentUser !== user) throw new Error("unauthenticated");
    return roomRequest<{ id: string }>(api, undefined, {
      action: "create", activityId, example: guide, ...details,
    });
  }

  try {
    return await (example ? withExploreUploads(example, { spaceId, activityId }, create) : create(null));
  } catch (error) {
    // An interrupted response can arrive after the assignment was committed.
    if (auth.currentUser === user) {
      const result = await roomRequest<ExploreTask>(`${api}?activity=${encodeURIComponent(activityId)}`).catch(() => null);
      if (result?.role === "teacher" && result.activity.id === activityId && auth.currentUser === user) return { id: activityId };
    }
    throw error;
  }
}
