import "server-only";

import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { isRecord, normalizeQuestions, safeString, safeStringArray } from "@/lib/quizSessions";
import { parseQuizSource, quizSourceAllowsOpenSharing, quizSourceHint, type QuizSource } from "@/lib/quizPublishing";
import { PublicationAccessError } from "@/lib/security/publicationAccess.server";

export const quizSourceCollection = "quizSources";

export async function recordQuizSource(db: Firestore, ownerId: string, source: QuizSource): Promise<string> {
  const ref = db.collection(quizSourceCollection).doc();
  await ref.create({ ownerId, source, createdAt: FieldValue.serverTimestamp() });
  return ref.id;
}

export function verifiedQuizSource(data: Record<string, unknown> | undefined, ownerId: string): QuizSource | null {
  return data?.ownerId === ownerId ? parseQuizSource(data.source) : null;
}

export function assertQuizOpenSource(
  source: QuizSource | null,
  draft: Record<string, unknown>,
): asserts source is "topic" | "paste" {
  if (quizSourceAllowsOpenSharing(source)) return;
  const knownSource = source ?? quizSourceHint(draft);
  if (knownSource === "lesson" || knownSource === "pdf") {
    throw new PublicationAccessError("Quizer fra leksjon eller PDF kan spilles live med kode eller QR.", 403);
  }
  throw new PublicationAccessError("Kilden til quizen er ukjent. Bruk Live med kode eller QR.", 403);
}

export function publicQuizFields(draft: Record<string, unknown>, source: "topic" | "paste") {
  const quiz = isRecord(draft.quiz) ? draft.quiz : {};
  const title = safeString(quiz.title || draft.title);
  const description = safeString(quiz.description || draft.description);
  const language = safeString(quiz.language || draft.language);
  const level = safeString(quiz.level || draft.level);
  const focus = safeString(quiz.focus || quiz.category || draft.focus || draft.quizCategory || draft.category);
  const difficulty = safeString(quiz.difficulty || draft.difficulty);
  const questionMode = safeString(quiz.questionMode || draft.questionMode);
  const tags = safeStringArray(quiz.tags ?? draft.tags);
  const sourceMode = source === "paste" ? "text" : "topic";
  const inputQuestions = Array.isArray(quiz.questions) ? quiz.questions : Array.isArray(draft.tasks) ? draft.tasks : [];
  const questions = inputQuestions.flatMap((input, index) => {
    const original = isRecord(input) ? input : {};
    const [question] = normalizeQuestions([{ ...original, type: original.questionType || original.type }]);
    if (!question) return [];
    const seconds = typeof original.seconds === "number" && Number.isFinite(original.seconds) ? original.seconds : 30;
    return [{ ...question, id: safeString(original.id, "quiz_q_" + (index + 1)), order: index + 1, seconds }];
  });
  const coverImageUrl = safeString(draft.coverImageUrl || draft.imageUrl);
  return {
    title, description, language, level, tags, focus, difficulty, questionMode, sourceMode,
    lessonType: "quiz", contentType: "quiz", textType: "quiz", texttype: "Quiz",
    category: focus, quizCategory: focus, quizSource: source,
    coverImageUrl, imageUrl: coverImageUrl, producerName: safeString(draft.producerName),
    quiz: { title, description, language, level, tags, focus, category: focus, difficulty, questionMode, sourceMode, questions },
    tasks: questions.map(question => ({ ...question, type: "quiz", questionType: question.type, prompt: question.question })),
  };
}

export function publicQuizRatings(existing: Record<string, unknown> | undefined) {
  const fields: Record<string, number> = {};
  for (const key of ["ratingCount", "ratingSum", "ratingAverage"]) {
    const value = existing?.[key];
    if (typeof value === "number" && Number.isFinite(value)) fields[key] = value;
  }
  return fields;
}
