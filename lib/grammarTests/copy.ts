import type { GrammarFocus, GrammarLanguage } from "./types";
const nb = {
  title: "Grammatikk og rettskriving", instructions: "Velg riktig ord eller form i hver setning.",
  paperInstructions: "Velg riktig ord eller form i hver setning. Sett ett kryss per oppgave.",
  sentence: "Setning", choose: "Velg …", chooseWord: "Velg ord i setning", of: "av", correctPlural: "riktige", wrongPlural: "feil", unanswered: "ubesvart",
  correct: "Riktig", wrong: "Feil", answer: "Riktig svar", listenGap: "Hør setningen", listenSolution: "Hør hele setningen", playing: "Spiller av …", stop: "Stopp lyd",
  gapHelp: "Du kan høre setningen med en pause ved tomrommet.", solutionHelp: "Du kan høre hele setningen med riktig svar.", saveAudio: "Lagre endringene for å prøve lydstøtten.",
};
const pt: typeof nb = {
  title: "Gramática e ortografia", instructions: "Escolha a palavra ou a forma correta em cada frase.",
  paperInstructions: "Escolha a forma correta em cada frase. Marque uma resposta por questão.",
  sentence: "Frase", choose: "Escolha …", chooseWord: "Escolha a palavra na frase", of: "de", correctPlural: "corretas", wrongPlural: "erradas", unanswered: "em branco",
  correct: "Correto", wrong: "Incorreto", answer: "Resposta correta", listenGap: "Ouça a frase", listenSolution: "Ouça a frase completa", playing: "Reproduzindo …", stop: "Parar áudio",
  gapHelp: "Você pode ouvir a frase com uma pausa na lacuna.", solutionHelp: "Você pode ouvir a frase completa com a resposta correta.", saveAudio: "Salve as alterações para testar o áudio.",
};
export function grammarLanguage(value: unknown): GrammarLanguage { return value === "pt-BR" ? "pt-BR" : "nb"; }
export function getGrammarCopy(language: string = "nb") { return language === "pt-BR" ? pt : nb; }
export function grammarLanguageLabel(language: string) { return language === "pt-BR" ? "Portugisisk (Brasil)" : "Norsk (bokmål)"; }
export function grammarFocusLabel(focus: GrammarFocus, language: GrammarLanguage, fallback: string) { return language === "pt-BR" && focus === "adjective" ? "Adjetivos – gênero e número" : fallback; }
