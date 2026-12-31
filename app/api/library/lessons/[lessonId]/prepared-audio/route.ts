import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { assertPersonalSpeechAccess, speechAccount, SpeechError } from "@/lib/audio/speech.server";
import { libraryAudioPilotEnabled, readyLibraryAudioPilot } from "@/lib/audio/libraryAudioPilot.server";
import { libraryPernillePlaybackEnabled } from "@/lib/audio/libraryPernilleProduction.server";
import { readPrivatePreparedAudio } from "@/lib/audio/privatePreparedAudio.server";
import { validSpaceFileId } from "@/lib/spaceFiles";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private,no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request, context: { params: Promise<{ lessonId: string }> }) {
  if (!libraryAudioPilotEnabled() && !libraryPernillePlaybackEnabled()) return new Response(null, { status: 404, headers });
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403, headers });
  const { lessonId } = await context.params;
  const textDigest = request.headers.get("x-321school-reading-text");
  if (!validSpaceFileId(lessonId) || !textDigest || !/^[a-f0-9]{64}$/.test(textDigest)) {
    return new Response(null, { status: 400, headers });
  }
  try {
    const account = await speechAccount(request);
    await assertPersonalSpeechAccess(account);
    const findAudio = () => getAdmin().db.runTransaction(
      tx => readyLibraryAudioPilot(tx, lessonId, textDigest), { readOnly: true },
    );
    const first = await findAudio();
    if (!first) return new Response(null, { status: 204, headers });
    const bytes = await readPrivatePreparedAudio(first.path, first);
    const currentAccount = await speechAccount(request);
    await assertPersonalSpeechAccess(currentAccount);
    const current = await findAudio();
    if (currentAccount.uid !== account.uid || !current
      || current.attachmentVersion !== first.attachmentVersion || current.generation !== first.generation) {
      return new Response(null, { status: 409, headers });
    }
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": first.contentType, "Content-Length": String(bytes.length) },
    });
  } catch (error) {
    const status = error instanceof SpeechError ? error.status : accountErrorStatus(error) ?? 503;
    return new Response(null, { status, headers });
  }
}
