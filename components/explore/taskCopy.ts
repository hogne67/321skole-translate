const nb = {
  kinds: { observe: "Observer", write: "Skriv", draw: "Tegn", discuss: "Diskuter", calculate: "Regn ut",
    choice: "Flervalg", riddle: "Gåte", action: "Gjør" },
  responses: { lines: "Skrivelinjer", drawing: "Tegnerute", both: "Tegn og skriv", grid: "Regnerute", check: "Avkryssing", none: "Ingen svarplass" },
  add: "Legg til oppgave", remove: "Fjern oppgave", confirm: "Fjerne oppgaven på alle språk?",
  up: "Flytt opp", down: "Flytt ned", done: "Ferdig", edit: "Rediger oppgave", type: "Oppgavetype",
  space: "Svarplass i elevheftet", prompt: "Oppgavetekst", hint: "Hint", solution: "Løsningsforslag",
  optional: "valgfritt", visible: "Elevene kan åpne hint og svar i guiden. Ved utskrift vises fasiten bare på lærerarket.",
  option: "Alternativ", more: "Legg til alternativ", correct: "Riktig alternativ", removeOption: "Fjern alternativ",
  clear: "Fjerne svaralternativene på alle språk?", incomplete: "Fyll ut oppgaveteksten og alle svaralternativene før deling.",
  empty: "Hva skal elevene gjøre her?", intro: "Velg oppgavetype og tilpass svarplassen i elevheftet.",
  manual: "Legg inn oversettelsen her. Endre type og rekkefølge på originalspråket.",
  fallback: "Oppgaven vises på originalspråket til teksten og eventuelle alternativer er oversatt.",
  completed: "Utført", auto: "Som valgt i oppgaven", printTasks: "Ta med oppgaver", pick: "Velg oppgaver på postarkene",
  split: "Lange oppgavesett fordeles på flere ark. Postnummeret beholdes.",
  skipped: "Uferdige oppgaver er utelatt. Fullfør dem i Oppgaver før utskrift.",
};
const en: typeof nb = {
  kinds: { observe: "Observe", write: "Write", draw: "Draw", discuss: "Discuss", calculate: "Calculate",
    choice: "Multiple choice", riddle: "Riddle", action: "Do" },
  responses: { lines: "Writing lines", drawing: "Drawing box", both: "Draw and write", grid: "Squared paper", check: "Checkbox", none: "No answer space" },
  add: "Add task", remove: "Remove task", confirm: "Remove this task in every language?",
  up: "Move up", down: "Move down", done: "Done", edit: "Edit task", type: "Task type",
  space: "Answer space in the booklet", prompt: "Task", hint: "Hint", solution: "Suggested answer",
  optional: "optional", visible: "Students can reveal hints and answers in the guide. Only the teacher sheet prints the answers.",
  option: "Option", more: "Add option", correct: "Correct option", removeOption: "Remove option",
  clear: "Remove the options in every language?", incomplete: "Complete the question and all its options before sharing.",
  empty: "What should students do here?", intro: "Pick a task type and adjust the answer space in the booklet.",
  manual: "Enter the translation here. Change the type and order in the original language.",
  fallback: "The task uses the original language until the text and any options are translated.",
  completed: "Done", auto: "As set for each task", printTasks: "Include tasks", pick: "Choose tasks for station sheets",
  split: "Long sets of tasks span multiple sheets with the same stop number.",
  skipped: "Incomplete tasks are omitted. Finish them in Tasks before printing.",
};
const pt: typeof nb = {
  kinds: { observe: "Observar", write: "Escrever", draw: "Desenhar", discuss: "Discutir", calculate: "Calcular",
    choice: "Múltipla escolha", riddle: "Enigma", action: "Fazer" },
  responses: { lines: "Linhas", drawing: "Desenho", both: "Desenhar e escrever", grid: "Quadriculado", check: "Caixa de seleção", none: "Sem espaço" },
  add: "Adicionar atividade", remove: "Remover atividade", confirm: "Remover esta atividade em todos os idiomas?",
  up: "Mover para cima", down: "Mover para baixo", done: "Concluir", edit: "Editar atividade", type: "Tipo de atividade",
  space: "Espaço para resposta no caderno", prompt: "Enunciado", hint: "Dica", solution: "Sugestão de resposta",
  optional: "opcional", visible: "Os alunos podem ver dicas e respostas no guia. Na impressão, as respostas aparecem apenas na folha do professor.",
  option: "Opção", more: "Adicionar opção", correct: "Opção correta", removeOption: "Remover opção",
  clear: "Remover as opções em todos os idiomas?", incomplete: "Preencha o enunciado e as opções antes de compartilhar.",
  empty: "O que os alunos devem fazer aqui?", intro: "Escolha o tipo de atividade e o espaço para responder no caderno.",
  manual: "Insira a tradução aqui. Altere o tipo e a ordem no idioma original.",
  fallback: "A atividade aparece no idioma original até que o texto e as opções sejam traduzidos.",
  completed: "Concluído", auto: "Conforme a atividade", printTasks: "Incluir atividades", pick: "Selecionar atividades nos cartazes",
  split: "Atividades longas são divididas em folhas com o mesmo número do ponto.",
  skipped: "Atividades incompletas são omitidas. Conclua as atividades antes de imprimir.",
};

export function taskCopy(locale: string) {
  const code = locale.split("-")[0];
  return code === "nb" ? nb : code === "pt" ? pt : en;
}
