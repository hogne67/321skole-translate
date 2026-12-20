import { PART_BYTES, partCount, validTourId } from "./cloudTours";
import { decodeGuide, MAX_GUIDE_FILE, type Guide } from "./guide";
import { validShareToken, type SharedTourManifest } from "./tourSharing";

export async function loadSharedTour(token: string, signal: AbortSignal): Promise<Guide> {
  if (!validShareToken(token)) throw new Error("not_found");
  async function read(query = "") {
    const response = await fetch("/api/explore/shared" + query, {
      credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
      signal, headers: { "X-Tour-Link": token },
    });
    if (response.status === 404) throw new Error("not_found");
    if (response.status === 409) throw new Error("changed");
    if (!response.ok) throw new Error("unavailable");
    return response;
  }
  async function open() {
    const { revision, bytes, parts } = await (await read()).json() as SharedTourManifest;
    if (!validTourId(revision) || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_GUIDE_FILE
      || parts !== partCount(bytes)) throw new Error("unavailable");
    const data = new Uint8Array(bytes);
    for (let i = 0; i < parts; i++) {
      const response = await read(`?revision=${revision}&part=${i}`);
      const part = new Uint8Array(await response.arrayBuffer());
      const offset = i * PART_BYTES;
      if (part.length !== Math.min(PART_BYTES, bytes - offset)) throw new Error("unavailable");
      data.set(part, offset);
    }
    return decodeGuide(new TextDecoder("utf-8", { fatal: true }).decode(data));
  }
  try {
    return await open();
  } catch (error) {
    // The author updated the tour between two requests. Retry once from the beginning.
    if (error instanceof Error && error.message === "changed" && !signal.aborted) return open();
    throw error;
  }
}
