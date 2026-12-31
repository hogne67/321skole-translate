import { getAdmin } from "@/lib/firebaseAdmin";
import { accountErrorStatus } from "@/lib/security/accountAccess.server";
import { assertPersonalSpeechAccess, speechAccount, SpeechError } from "@/lib/audio/speech.server";
import { libraryAudioPilotEnabled, readyLibraryAudioPilot } from "@/lib/audio/libraryAudioPilot.server";
import { libraryPernillePlaybackEnabled } from "@/lib/audio/libraryPernilleProduction.server";
import { readPrivatePreparedAudio } from "@/lib/audio/privatePreparedAudio.server";
import { preparedSpaceAudioSizeHeader } from "@/lib/audio/preparedSpaceAudio";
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
  let stage = "account";
  try {
    const account = await speechAccount(request);
    await assertPersonalSpeechAccess(account);
    const findAudio = () => getAdmin().db.runTransaction(
      tx => readyLibraryAudioPilot(tx, lessonId, textDigest), { readOnly: true },
    );
    stage = "publication";
    const first = await findAudio();
    if (!first) {
      console.info("library-prepared-audio", { stage, status: 204 });
      return new Response(null, { status: 204, headers });
    }
    stage = "private-file";
    const bytes = await readPrivatePreparedAudio(first.path, first);
    stage = "revalidate";
    const currentAccount = await speechAccount(request);
    await assertPersonalSpeechAccess(currentAccount);
    const current = await findAudio();
    if (currentAccount.uid !== account.uid || !current
      || current.attachmentVersion !== first.attachmentVersion || current.generation !== first.generation) {
      return new Response(null, { status: 409, headers });
    }
    console.info("library-prepared-audio", { stage, status: 200 });
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers, "Content-Type": first.contentType, "Content-Length": String(bytes.length),
        [preparedSpaceAudioSizeHeader]: String(bytes.length),
      },
    });
  } catch (error) {
    const status = error instanceof SpeechError ? error.status : accountErrorStatus(error) ?? 503;
    const cause = error instanceof Error
      && ["Prepared audio storage unavailable", "Prepared audio storage mismatch", "Prepared audio integrity mismatch"].includes(error.message)
      ? error.message : undefined;
    const code = typeof error === "object" && error !== null && "code" in error
      && typeof error.code === "number" ? error.code : undefined;
    console.warn("library-prepared-audio", { stage, status, cause, code });
    return new Response(null, { status, headers });
  }
}
