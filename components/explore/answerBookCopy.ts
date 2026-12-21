const nb = {
  title: "Mine svar", close: "Lukk", pending: "Ikke besvart",
  visited: "Du har besøkt alle postene!", ready: "Du har funnet alle sporene!", dismiss: "Lukk meldingen",
  clues: "{count} av {total} spor", need: "Svar på oppgavene med spor for å låse opp rebusen.",
  answer: "Svar på oppgaven for å få et spor.", correct: "Riktig svar gir et spor.", retry: "Prøv igjen for å få sporet.",
  found: "Du fant et spor!", solve: "Løs rebusen", word: "Hvilket ord blir det?", code: "Hva er koden?",
  check: "Sjekk svar", wrong: "Ikke helt. Se på sporene og prøv igjen.", done: "Du løste rebusen!",
  unfinished: "Gjør ferdig rebusen i «Avslutning» før du deler turen.",
};

const en: typeof nb = {
  title: "My answers", close: "Close", pending: "Not answered",
  visited: "You’ve visited every stop!", ready: "You’ve found all the clues!", dismiss: "Dismiss message",
  clues: "{count} of {total} clues", need: "Complete the tasks with clues to unlock the puzzle.",
  answer: "Answer this task to collect a clue.", correct: "A correct answer gives you a clue.", retry: "Try again to collect the clue.",
  found: "You found a clue!", solve: "Solve the puzzle", word: "What’s the word?", code: "What’s the code?",
  check: "Check answer", wrong: "Not quite. Look at your clues and try again.", done: "You solved the puzzle!",
  unfinished: "Finish the puzzle in “Ending” before sharing the tour.",
};

const pt: typeof nb = {
  title: "Minhas respostas", close: "Fechar", pending: "Sem resposta",
  visited: "Você visitou todos os pontos!", ready: "Você encontrou todas as pistas!", dismiss: "Fechar aviso",
  clues: "{count} de {total} pistas", need: "Faça as tarefas com pistas para desbloquear o enigma.",
  answer: "Responda para obter uma pista.", correct: "A resposta certa dá uma pista.", retry: "Tente de novo para ganhar a pista.",
  found: "Você encontrou uma pista!", solve: "Resolver o enigma", word: "Qual é a palavra?", code: "Qual é o código?",
  check: "Conferir", wrong: "Quase! Veja as pistas e tente de novo.", done: "Você resolveu o enigma!",
  unfinished: "Conclua o enigma na aba de encerramento antes de compartilhar o roteiro.",
};

export function answerBookCopy(locale: string) {
  return locale === "nb" ? nb : locale === "pt" ? pt : en;
}
