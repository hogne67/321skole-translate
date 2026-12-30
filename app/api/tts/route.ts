import { getAdmin } from "@/lib/firebaseAdmin";
import { supportsReadingPractice } from "@/lib/a1start/readingPractice";
import { validGrammarId } from "@/lib/grammarTests/types";
import { approvedReadingFallbackHeader, approvedReadingFallbackValue } from "@/lib/audio/approvedReadingFallback";
import {
  approvedReadingPassage, assignedSpeechSource, isCurrentSpeechLesson, matchesApprovedReadingInput,
} from "@/lib/audio/approvedSpeech.server";
import {
  approvedSpeechMessage, approvedSpeechSpace, assertPersonalSpeechAccess, requireApprovedSpeech,
  speechAccount, speechBody, SpeechError, speechFailure, synthesizeApprovedReading,
} from "@/lib/audio/speech.server";

export const runtime = "nodejs";
export const maxDuration = 45;

const readingFields = new Set(["lessonId", "spaceId", "text", "lang", "voice", "readingPassage"]);

export async function POST(req: Request) {
  try {
    const account = await speechAccount(req);
    const body = await speechBody(req);
    if (!validGrammarId(body.lessonId)) throw new SpeechError(400, "Velg en gyldig oppgave.");
    if (body.readingPassage !== true || typeof body.text !== "string" || body.text.length > 4000
      || typeof body.lang !== "string" || !supportsReadingPractice(body.lang)
      || Object.keys(body).some(key => !readingFields.has(key))) {
      throw new SpeechError(403, approvedSpeechMessage);
    }

    let passage;
    if (body.spaceId !== undefined) {
      if (!validGrammarId(body.spaceId)) throw new SpeechError(400, "Ugyldig Space.");
      const { db } = await approvedSpeechSpace(account, body.spaceId);
      const assignment = (await db.doc(`spaces/${body.spaceId}/lessons/${body.lessonId}`).get()).data();
      if (!isCurrentSpeechLesson(assignment)) throw new SpeechError(404, "Oppgaven finnes ikke.");
      const source = requireApprovedSpeech(await assignedSpeechSource(db, assignment));
      requireApprovedSpeech(approvedReadingPassage(source));
      passage = requireApprovedSpeech(approvedReadingPassage(assignment));
    } else {
      await assertPersonalSpeechAccess(account);
      if (account.role !== "teacher" && account.role !== "student" && account.role !== "creator") {
        throw new SpeechError(403, approvedSpeechMessage);
      }
      const lesson = (await getAdmin().db.doc(`lessons/${body.lessonId}`).get()).data();
      if (!isCurrentSpeechLesson(lesson) || lesson.ownerId !== account.uid) {
        throw new SpeechError(404, "Oppgaven finnes ikke.");
      }
      passage = requireApprovedSpeech(approvedReadingPassage(lesson));
    }
    if (!matchesApprovedReadingInput(body.text, passage)) throw new SpeechError(403, approvedSpeechMessage);

    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(38_000)]);
    const inSpace = typeof body.spaceId === "string";
    if (inSpace && process.env.APPROVED_SPEECH_GENERATION !== "true") {
      const failure = speechFailure(new SpeechError(403, "Ny lydgenerering er slått av."));
      failure.headers.set(approvedReadingFallbackHeader, approvedReadingFallbackValue);
      return failure;
    }
    try {
      const audio = await synthesizeApprovedReading(account, passage, signal);
      return Response.json({ voice: "marin", ...audio, lang: "no" }, { headers: { "Cache-Control": "private,no-store" } });
    } catch (error) {
      const failure = speechFailure(error);
      if (inSpace && !req.signal.aborted && [502, 503, 504].includes(failure.status)) {
        failure.headers.set(approvedReadingFallbackHeader, approvedReadingFallbackValue);
      }
      return failure;
    }
  } catch (error) {
    return speechFailure(error);
  }
}
