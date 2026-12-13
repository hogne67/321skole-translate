import { auth } from "@/lib/firebase";
import { speechHeaders } from "@/lib/audio/headers.client";
import { uploadPrivateSpaceFile } from "@/lib/spaceFiles.client";
import { privateSpaceFileUrlId, type SpaceFileScope } from "@/lib/spaceFiles";
import type { Guide } from "./guide";
import { exploreMediaKinds } from "./media";

export async function normalizeExplorePhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image unavailable");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error("Image unavailable")), "image/webp", 0.87,
    ));
  } finally {
    bitmap.close();
  }
}

export async function withExploreUploads<T>(
  guide: Guide, scope: Pick<SpaceFileScope, "spaceId" | "activityId" | "submissionId">,
  persist: (next: Guide) => Promise<T>,
) {
  const user = auth.currentUser;
  if (!user) throw new Error("unauthenticated");
  const checkSession = () => { if (auth.currentUser !== user) throw new Error("unauthenticated"); };
  const next = { ...guide, stops: guide.stops.map(stop => ({ ...stop })) };
  const uploads: string[] = [];
  const example = scope.submissionId === undefined;
  try {
    for (const stop of next.stops) {
      for (const kind of exploreMediaKinds) {
        if (!stop[kind].startsWith("data:")) continue;
        try {
          const source = await (await fetch(stop[kind])).blob();
          const blob = example && kind === "image" ? await normalizeExplorePhoto(source) : source;
          checkSession();
          const purpose = example ? `explore_example_${kind}` as const : `explore_${kind}` as const;
          const result = await uploadPrivateSpaceFile({ ...scope, segmentId: stop.id, purpose }, blob);
          if (!privateSpaceFileUrlId(result.imageUrl)) throw new Error("Invalid file URL");
          uploads.push(result.imageUrl);
          stop[kind] = result.imageUrl;
        } catch {
          throw new Error("media_upload");
        }
      }
    }
    checkSession();
    return await persist(next);
  } catch (error) {
    if (auth.currentUser === user && uploads.length) {
      await Promise.allSettled(uploads.map(async url => {
        const headers = await speechHeaders();
        checkSession();
        await fetch(url, { method: "DELETE", headers });
      }));
    }
    throw error;
  }
}
