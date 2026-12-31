import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { validSpaceFileId } from "@/lib/spaceFiles";
import { isPreparedSpaceAudioPart, preparedSpaceAudioSizeHeader } from "@/lib/audio/preparedSpaceAudio";
import {
  listPreparedSpaceAudio, PreparedSpaceAudioError, readPreparedSpaceAudio,
} from "@/lib/audio/preparedSpaceAudio.server";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private,no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(req: Request, context: { params: Promise<{ spaceId: string; assignmentId: string }> }) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return new Response(null, { status: 401, headers });
  if (req.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403, headers });
  const scope = await context.params;
  const query = new URL(req.url).searchParams;
  const part = query.get("part");
  const rendition = query.get("rendition");
  const libraryOnly = rendition === "library";
  const digest = req.headers.get("x-321school-reading-text");
  if (!validSpaceFileId(scope.spaceId) || !validSpaceFileId(scope.assignmentId)
    || (rendition !== null && !libraryOnly) || (libraryOnly && part !== null && part !== "original")
    || part !== null && (!isPreparedSpaceAudioPart(part) || !digest || !/^[a-f0-9]{64}$/.test(digest))) {
    return new Response(null, { status: 400, headers });
  }
  try {
    const checkSession = () => getAdmin().auth.verifyIdToken(token, true);
    const actor = await checkSession();
    if (part === null) return Response.json({ parts: await listPreparedSpaceAudio(scope, actor, libraryOnly) }, { headers });
    const { bytes, contentType } = await readPreparedSpaceAudio(scope, actor, part, digest!, checkSession, libraryOnly);
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers, "Content-Type": contentType, "Content-Length": String(bytes.length),
        [preparedSpaceAudioSizeHeader]: String(bytes.length),
      },
    });
  } catch (error) {
    const status = error instanceof PreparedSpaceAudioError ? error.status : accountErrorStatus(error) ?? 503;
    return new Response(null, { status, headers });
  }
}
