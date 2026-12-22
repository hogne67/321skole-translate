import "server-only";
import { getAdmin } from "@/lib/firebaseAdmin";
import { ownsSpaceSubmission, submissionBelongsToPath } from "@/lib/security/spaceAccess.server";
import { parseGrammarTasks, parseGrammarTest, validGrammarId } from "@/lib/grammarTests/types";
import {
  approvedGrammarParts, approvedGrammarWorksheet, assignedSpeechSource, isCurrentSpeechLesson,
  matchesApprovedGrammarAssignment,
} from "@/lib/audio/approvedSpeech.server";
import {
  approvedSpeechMessage, approvedSpeechSpace, assertPersonalSpeechAccess, requireApprovedSpeech,
  speechAccount, speechBody, SpeechError, speechFailure, synthesizeApprovedGrammar,
} from "@/lib/audio/speech.server";

export const runtime = "nodejs";
export const maxDuration = 80;

const personalFields = new Set(["lessonId", "revision", "taskId", "mode"]);
const spaceFields = new Set(["spaceId", "assignmentId", "taskId", "mode"]);

export async function POST(req: Request) {
  try {
    const account = await speechAccount(req);
    const body = await speechBody(req);
    if (!validGrammarId(body.taskId) || (body.mode !== "gap" && body.mode !== "solution")) {
      throw new SpeechError(400, "Ugyldig oppgave.");
    }
    if (Object.keys(body).some(key => !(body.spaceId === undefined ? personalFields : spaceFields).has(key))) {
      throw new SpeechError(403, approvedSpeechMessage);
    }

    if (body.spaceId !== undefined) {
      if (!validGrammarId(body.spaceId) || !validGrammarId(body.assignmentId)) {
        throw new SpeechError(400, "Ugyldig prøve.");
      }
      const { db, access } = await approvedSpeechSpace(account, body.spaceId);
      const path = `spaces/${body.spaceId}/lessons/${body.assignmentId}`;
      const assignment = (await db.doc(path).get()).data();
      if (!isCurrentSpeechLesson(assignment) || assignment.lessonType !== "grammar_test") {
        throw new SpeechError(404, "Prøven finnes ikke.");
      }
      if (assignment.grammarAudioEnabled !== true) {
        throw new SpeechError(403, "Læreren har slått av lydstøtte i denne prøven.");
      }
      if (body.mode === "solution" && !access.canTeach) {
        const id = `${body.spaceId}_${body.assignmentId}_${access.participantId}`;
        const submission = (await db.doc(`${path}/submissions/${id}`).get()).data();
        if (!submission || !ownsSpaceSubmission(submission, account.uid, access.participantId)
          || !submissionBelongsToPath(submission, body.spaceId, body.assignmentId)
          || !["submitted", "reviewed", "approved"].includes(String(submission.status))) {
          throw new SpeechError(403, "Hele setningen kan høres etter at svarene er levert og rettet.");
        }
      }
      const tasks = parseGrammarTasks(assignment.tasks);
      if (!tasks?.some(task => task.id === body.taskId)) throw new SpeechError(400, "Ugyldig oppgave.");
      const source = requireApprovedSpeech(await assignedSpeechSource(db, assignment));
      if (source.lessonType !== "grammar_test" || !approvedGrammarWorksheet(source.grammarTest)
        || !matchesApprovedGrammarAssignment(assignment)) {
        throw new SpeechError(403, approvedSpeechMessage);
      }
    } else {
      await assertPersonalSpeechAccess(account);
      if (account.role !== "teacher") throw new SpeechError(403, approvedSpeechMessage);
      if (!validGrammarId(body.lessonId) || !validGrammarId(body.revision)) {
        throw new SpeechError(400, "Lagre prøven før du prøver lydstøtten.");
      }
      const lesson = (await getAdmin().db.doc(`lessons/${body.lessonId}`).get()).data();
      if (!isCurrentSpeechLesson(lesson) || lesson.ownerId !== account.uid || lesson.lessonType !== "grammar_test") {
        throw new SpeechError(404, "Prøven finnes ikke.");
      }
      if (lesson.grammarRevision !== body.revision) {
        throw new SpeechError(409, "Prøven er endret. Åpne eller lagre den på nytt.");
      }
      const test = parseGrammarTest(lesson.grammarTest);
      if (!test?.audioEnabled) throw new SpeechError(403, "Lydstøtte er slått av.");
      if (!test.tasks.some(task => task.id === body.taskId)) throw new SpeechError(400, "Ugyldig oppgave.");
      if (!approvedGrammarWorksheet(test)) throw new SpeechError(403, approvedSpeechMessage);
    }

    const approved = requireApprovedSpeech(approvedGrammarParts(body.taskId, body.mode));
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(70_000)]);
    const parts = await synthesizeApprovedGrammar(account, approved, signal);
    return Response.json({ parts }, { headers: { "Cache-Control": "private,no-store" } });
  } catch (error) {
    return speechFailure(error);
  }
}
