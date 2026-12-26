import type { LessonTaskCounts } from "../lessons/tasks";

export const READING_PRACTICE_MODE = "reading_practice";

export const TABLE_READING_EXAMPLE = Object.freeze({
  title: "På bordet",
  text: [
    "Jeg ser en banan.",
    "Den er gul.",
    "Jeg ser en tomat.",
    "Den er rød.",
    "Jeg tar bananen.",
    "Så tar jeg tomaten.",
    "Jeg tar en bit.",
  ].join("\n"),
});

export const READING_PRACTICE_TEXT_TYPES = {
  one_syllable: "reading_practice_one_syllable",
  one_and_two_syllables: "reading_practice_one_and_two_syllables",
  one_to_three_syllables: "reading_practice_one_to_three_syllables",
} as const;

export type ReadingPracticeStage = keyof typeof READING_PRACTICE_TEXT_TYPES;

// Route only the matching passage to the catalogue. The server still verifies
// access, the stored source and the approved content before generating audio.
export function isTableReadingCandidate(
  lesson: { title?: unknown; level?: unknown } | null | undefined,
  stage: ReadingPracticeStage | null,
  spokenText: string,
): boolean {
  return stage === "one_to_three_syllables" && lesson?.title === TABLE_READING_EXAMPLE.title
    && (lesson.level === "A1_START" || lesson.level === "A1Start")
    && spokenText.trim().replaceAll("\r\n", "\n").normalize("NFC") === TABLE_READING_EXAMPLE.text;
}

export const READING_PRACTICE_STAGES = Object.keys(READING_PRACTICE_TEXT_TYPES) as ReadingPracticeStage[];

export const READING_PRACTICE_TASK_DEFAULTS = { mcq: 2, trueFalse: 2, facts: 0, reflection: 1 } satisfies LessonTaskCounts;
export const READING_PRACTICE_OPEN_QUESTION = "Hva ser du?";

export function isReadingPracticeStage(value: unknown): value is ReadingPracticeStage {
  return typeof value === "string" && Object.hasOwn(READING_PRACTICE_TEXT_TYPES, value);
}

export function showsReadingPracticeWordDivisions(stage: ReadingPracticeStage | null): boolean {
  return stage !== null && stage !== "one_syllable";
}

export function supportsReadingPractice(language: string): boolean {
  return ["nb", "no"].includes(language.trim().toLowerCase());
}
