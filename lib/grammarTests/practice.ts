import type { GrammarTest } from "./types";

export const GRAMMAR_PRACTICE_HREF = "/tools/grammar-tests?preset=og-aa";

const OG_AA_SENTENCES = [
  { prompt: "Mina liker ___ lese før hun legger seg.", answer: "å", explanation: "Etter liker bruker vi her å foran infinitiven lese." },
  { prompt: "Vi har bestemt oss for ___ ta bussen.", answer: "å", explanation: "I uttrykket bestemt oss for å ta bruker vi infinitivsmerket å." },
  { prompt: "Jonas lager middag ___ dekker bordet.", answer: "og", explanation: "Og binder sammen de to handlingene lager middag og dekker bordet." },
  { prompt: "Husk ___ lukke vinduet før du går.", answer: "å", explanation: "Etter husk bruker vi her å foran infinitiven lukke." },
  { prompt: "På bordet står det kopper ___ glass.", answer: "og", explanation: "Og binder sammen substantivene kopper og glass." },
  { prompt: "Læreren forklarer ___ viser et eksempel.", answer: "og", explanation: "Og binder sammen de to handlingene forklarer og viser." },
  { prompt: "Hun håper ___ finne nøklene i sekken.", answer: "å", explanation: "Etter håper bruker vi å foran infinitiven finne." },
  { prompt: "Barna gleder seg til ___ besøke bestemor.", answer: "å", explanation: "I uttrykket gleder seg til å besøke bruker vi infinitivsmerket å." },
  { prompt: "Jeg tar på meg jakken ___ går ut.", answer: "og", explanation: "Og binder sammen de to handlingene tar på meg jakken og går ut." },
  { prompt: "Både Sara ___ Amir kommer på besøk.", answer: "og", explanation: "Det faste uttrykket både … og binder sammen de to navnene." },
] as const;

/** A fresh editable copy in the ordinary grammar format; opening never generates or saves content. */
export function createOgAaPractice(): GrammarTest {
  return {
    version: 1, title: "Og eller å", language: "nb", level: "A2", focus: "og_aa",
    topic: "Og eller å i hverdagen", audioEnabled: false,
    tasks: OG_AA_SENTENCES.map((sentence, index) => ({
      id: `og-aa-${index + 1}`, order: index + 1, type: "mcq", focus: "og_aa",
      prompt: sentence.prompt, options: index % 3 === 1 ? ["å", "og"] : ["og", "å"],
      correctAnswer: sentence.answer, explanation: sentence.explanation,
    })),
  };
}

export function initialGrammarPractice(params: Pick<URLSearchParams, "get">): GrammarTest | null {
  // A saved-content link always wins, even if it also contains a preset parameter.
  return !params.get("edit") && params.get("preset") === "og-aa" ? createOgAaPractice() : null;
}
