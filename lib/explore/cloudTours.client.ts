import { auth } from "@/lib/firebase";
import { MAX_TOUR_BYTES, PART_BYTES, partCount, readTour, validTourId, type SavedTour, type TourDocument, type TourSummary } from "./cloudTours";

function connection(uid: string) {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || user.isAnonymous) throw new Error("unauthenticated");
  return async (params: Record<string, string>, options: RequestInit = {}) => {
    const token = await user.getIdToken();
    if (auth.currentUser !== user) throw new Error("unauthenticated");
    const response = await fetch("/api/explore/tours?" + new URLSearchParams(params), {
      ...options, headers: { Authorization: "Bearer " + token }, cache: "no-store",
    });
    const bytes = await response.arrayBuffer();
    if (auth.currentUser !== user) throw new Error("unauthenticated");
    if (!response.ok) throw new Error(response.status === 409 ? "conflict" : response.status === 413 ? "too_large" : "unavailable");
    return bytes;
  };
}

function parse<T>(bytes: ArrayBuffer): T {
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function listTours(uid: string) {
  return parse<TourSummary[]>(await connection(uid)({}));
}

export async function openTour(uid: string, id: string, signal?: AbortSignal): Promise<SavedTour> {
  if (!validTourId(id)) throw new Error("invalid_id");
  const request = connection(uid);
  const summary = parse<TourSummary>(await request({ id }, { signal }));
  if (summary.bytes < 1 || summary.bytes > MAX_TOUR_BYTES) throw new Error("invalid_size");
  const bytes = new Uint8Array(summary.bytes);
  for (let i = 0; i < partCount(summary.bytes); i++) {
    const part = await request({ id, revision: summary.revision, part: String(i) }, { signal });
    if (part.byteLength !== Math.min(PART_BYTES, summary.bytes - i * PART_BYTES)) throw new Error("incomplete");
    bytes.set(new Uint8Array(part), i * PART_BYTES);
  }
  return { summary, ...readTour(bytes) };
}

export async function saveTour(uid: string, data: TourDocument, prior: TourSummary | null) {
  const request = connection(uid);
  const payload = new Blob([JSON.stringify(data)]);
  if (payload.size > MAX_TOUR_BYTES) throw new Error("too_large");
  const id = prior?.id ?? crypto.randomUUID();
  const base = prior?.revision ?? "new";
  const upload = crypto.randomUUID();
  const parts = partCount(payload.size);
  for (let i = 0; i < parts; i++) {
    const result = await request({ id, base, upload, part: String(i), parts: String(parts) }, {
      method: "PUT", body: payload.slice(i * PART_BYTES, (i + 1) * PART_BYTES, "application/octet-stream"),
    });
    if (i === parts - 1) return parse<TourSummary>(result);
  }
  throw new Error("empty_document");
}

export async function deleteTour(uid: string, { id, revision }: TourSummary) {
  await connection(uid)({ id, revision }, { method: "DELETE" });
}
