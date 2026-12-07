import type { GrammarFocus, GrammarLevel } from "./types";
export const GRAMMAR_PRACTICE_HREF = "/tools/grammar-tests";
export const PRACTICE_LEVELS = ["A1Start", "A1", "A2", "B1", "B2"] as const;
export type PracticeLevel = typeof PRACTICE_LEVELS[number];
export function isPracticeLevel(level: unknown): level is PracticeLevel { return PRACTICE_LEVELS.includes(level as PracticeLevel); }
// Content-language availability is independent of the interface language.
export const PRACTICE_LANGUAGES = [{ id: "nb", label: "Norsk (bokmål)" }] as const;
export const PRACTICE_AREAS = [{ id: "spelling", label: "Rettskriving" }, { id: "grammar", label: "Grammatikk" }] as const;
export type PracticeArea = typeof PRACTICE_AREAS[number]["id"];
export const PRACTICE_TOPICS: { id: GrammarFocus; area: PracticeArea; label: string }[] = [
  { id: "og_aa", area: "spelling", label: "Og eller å" },
  { id: "den_det", area: "grammar", label: "Den eller det" },
  { id: "verb", area: "grammar", label: "Riktig form av verbet" },
  { id: "noun", area: "grammar", label: "Riktig form av substantivet" },
  { id: "adjective", area: "grammar", label: "Riktig form av adjektivet" },
  { id: "mixed_words", area: "grammar", label: "Blandet ordvalg: og/å og den/det" },
];
export type PracticeSelection = { language: "nb"; area: PracticeArea; focus: GrammarFocus; level: GrammarLevel; count: number };
export const DEFAULT_PRACTICE_SELECTION: PracticeSelection = { language: "nb", area: "spelling", focus: "og_aa", level: "A2", count: 12 };
export function areaForFocus(focus: GrammarFocus): PracticeArea { return PRACTICE_TOPICS.find(topic => topic.id === focus)!.area; }
