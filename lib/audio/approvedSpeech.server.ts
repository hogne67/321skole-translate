import "server-only";
import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { TABLE_READING_EXAMPLE, supportsReadingPractice } from "@/lib/a1start/readingPractice";
import { getReadingPracticeStage, readingPracticeSpokenText } from "@/lib/a1start/readingPracticeText";
import { createPracticeWorksheet } from "@/lib/grammarTests/practice";
import { grammarSpeechParts } from "@/lib/grammarTests/audio";
import { parseGrammarTasks, parseGrammarTest, validGrammarId, type GrammarTest } from "@/lib/grammarTests/types";

const approvedTextBrand = Symbol("approved speech text");

export type ApprovedSpeechText = Readonly<{
  text: string;
  language: "nb";
  [approvedTextBrand]: true;
}>;

function approvedText(text: string): ApprovedSpeechText {
  return Object.freeze<ApprovedSpeechText>({ text, language: "nb", [approvedTextBrand]: true });
}

export function isApprovedSpeechText(value: ApprovedSpeechText): boolean {
  return value[approvedTextBrand] === true;
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// These digests pin the reviewed, non-personal versions. Editing a catalog entry
// does not approve its replacement. The provider reads the source in code.
const tableReadingDigest = "13a3af8b71fb8a4b17e3b9022281b3430f4ff23c0e4611c6f736f8b00cb7456c";
const denDetWorksheetDigest = "90c0b925959206d598b594bfaf14465f94ee6b7d60906c9b189f66cdc82c9ecd";
const tableText = approvedText(TABLE_READING_EXAMPLE.text);
const denDetWorksheet = createPracticeWorksheet({
  language: "nb", area: "grammar", focus: "den_det", level: "A1Start", count: 10,
});

function worksheetContent(test: GrammarTest): string {
  const { version, title, language, level, focus, topic, tasks } = test;
  return JSON.stringify([version, title, language, level, focus, topic,
    tasks.map(task => [
      task.id, task.order, task.type, task.focus, task.prompt, task.options, task.correctAnswer, task.explanation,
    ]),
  ]);
}

const denDetApproved = denDetWorksheet !== null && sha256(worksheetContent(denDetWorksheet)) === denDetWorksheetDigest;
const tableReadingApproved = sha256(TABLE_READING_EXAMPLE.title + "\n" + TABLE_READING_EXAMPLE.text) === tableReadingDigest;

export function isCurrentSpeechLesson(lesson: Record<string, unknown> | undefined): lesson is Record<string, unknown> {
  return !!lesson && !lesson.deletedAt && lesson.archived !== true
    && !["archived", "deleted", "inactive"].includes(String(lesson.status ?? "").trim().toLowerCase());
}

function normalizedReadingText(text: string): string {
  return text.trim().replaceAll("\r\n", "\n").normalize("NFC");
}

export function approvedReadingPassage(lesson: Record<string, unknown>): ApprovedSpeechText | null {
  if (!tableReadingApproved || lesson.title !== TABLE_READING_EXAMPLE.title
    || typeof lesson.language !== "string" || !supportsReadingPractice(lesson.language)
    || (lesson.level !== "A1_START" && lesson.level !== "A1Start")
    || getReadingPracticeStage(lesson.textType, lesson.language) !== "one_to_three_syllables") return null;
  const texts = [lesson.sourceText, lesson.text].filter(value => value != null && value !== "");
  return texts.length > 0 && texts.every(text => typeof text === "string"
    && normalizedReadingText(readingPracticeSpokenText(text)) === tableText.text) ? tableText : null;
}

export function matchesApprovedReadingInput(input: string, passage: ApprovedSpeechText): boolean {
  return normalizedReadingText(input) === passage.text;
}

export function approvedGrammarWorksheet(raw: unknown): boolean {
  const test = parseGrammarTest(raw);
  return denDetApproved && !!test && test.audioEnabled && sha256(worksheetContent(test)) === denDetWorksheetDigest;
}

export function matchesApprovedGrammarAssignment(assignment: Record<string, unknown>): boolean {
  const tasks = parseGrammarTasks(assignment.tasks);
  return denDetApproved && !!denDetWorksheet && !!tasks && assignment.grammarAudioEnabled === true
    && assignment.title === denDetWorksheet.title && assignment.language === denDetWorksheet.language
    && assignment.level === denDetWorksheet.level && assignment.topic === denDetWorksheet.topic
    && sha256(worksheetContent({ ...denDetWorksheet, tasks })) === denDetWorksheetDigest;
}

export function approvedGrammarParts(taskId: string, mode: "gap" | "solution"): readonly (ApprovedSpeechText | number)[] | null {
  const task = denDetApproved ? denDetWorksheet?.tasks.find(item => item.id === taskId) : undefined;
  return task ? grammarSpeechParts(task, mode).map(part => typeof part === "number" ? part : approvedText(part)) : null;
}

export async function assignedSpeechSource(db: Firestore, assignment: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  if (assignment.status !== "active" || assignment.sourceType !== "myContent" || !validGrammarId(assignment.sourceId)
    || typeof assignment.assignedByUid !== "string" || !assignment.assignedByUid) return null;
  const source = (await db.doc(`lessons/${assignment.sourceId}`).get()).data();
  return isCurrentSpeechLesson(source) && source.ownerId === assignment.assignedByUid ? source : null;
}
