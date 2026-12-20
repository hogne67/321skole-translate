const nb = {
  walk: "Gå turen", build: "Lag egen tur med denne som eksempel",
  hint: "Elevene åpner guiden direkte fra oppgavelista. Senere endringer i turen deles ikke automatisk.",
  note: "Beskjed til elevene (valgfritt)", close: "Lukk",
  invalid: "Gi turen og alle postene en tittel. Legg inn tekst, lyd, bilde eller en oppgave på hver post, og fyll ut alle oppgavene.",
  changed: "Turen er endret. Oppdater Mitt innhold og se over turen før du deler.",
};

const en: typeof nb = {
  walk: "Take the tour", build: "Create a tour using this example",
  hint: "Students open the guide directly from their task list. Later edits to the tour are not shared automatically.",
  note: "Message to students (optional)", close: "Close",
  invalid: "Give the tour and each stop a title. Add text, audio, an image or a task to every stop and complete all tasks.",
  changed: "The tour has changed. Refresh My content and review the tour before sharing.",
};

const pt: typeof nb = {
  walk: "Fazer o percurso", build: "Criar um roteiro com este exemplo",
  hint: "Os alunos abrem o guia diretamente na lista de atividades. Alterações posteriores no roteiro não são compartilhadas automaticamente.",
  note: "Mensagem aos alunos (opcional)", close: "Fechar",
  invalid: "Dê um título ao roteiro e a cada parada. Inclua texto, áudio, imagem ou atividade em cada parada e complete todas as atividades.",
  changed: "O roteiro foi alterado. Atualize Meu conteúdo e revise o roteiro antes de compartilhar.",
};

export function tourShareCopy(locale: string) {
  return locale === "nb" ? nb : locale === "pt" ? pt : en;
}
