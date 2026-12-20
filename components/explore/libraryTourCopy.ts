const nb = {
  title: "Uteaktiviteter", intro: "Finn en tur og tilpass den til din klasse.", publish: "Publiser i biblioteket",
  manage: "Publiser en av mine turer", use: "Bruk en kopi", save: "Lagre i Mitt innhold", cancel: "Avbryt",
  keep: "Behold plasseringene", local: "Plasser postene selv", localHelp: "Kopien får med alle postene. Kartplasseringer, gangrute og veipunkter med beskjeder fjernes.",
  notice: "Alle innloggede lærere kan kopiere turen med bilder, lyd, oversettelser, oppgaver og kart med veipunkter og beskjeder. Sjekk at du kan dele innholdet.",
  saved: "Denne versjonen er publisert.", update: "Oppdater bibliotekversjonen", view: "Åpne biblioteket",
  published: "Publisert i biblioteket", withdraw: "Trekk fra biblioteket", confirmWithdraw: "Vil du trekke turen fra biblioteket? Lærere beholder kopiene de allerede har lagret.",
  withdrawn: "Turen er trukket fra biblioteket.", more: "Vis flere turer", empty: "Det er ingen publiserte turer ennå.",
  loading: "Laster …", error: "Kunne ikke fullføre. Prøv igjen.", changed: "Turen er endret. Last inn på nytt for å bruke siste versjon.",
  incomplete: "Gi turen og postene titler. Fullfør innholdet, oppgavene og eventuell rebus før publisering.",
  access: "Logg inn som lærer for å bruke turbiblioteket.", retry: "Last inn på nytt", mine: "Din publisering", stops: "poster", placement: "Kart i kopien",
};
const en: typeof nb = {
  title: "Outdoor activities", intro: "Find a tour and adapt it for your class.", publish: "Publish to the library",
  manage: "Publish one of my tours", use: "Use a copy", save: "Save to My content", cancel: "Cancel",
  keep: "Keep locations", local: "Place the stops myself", localHelp: "All stops are included. Locations, the walking route, waypoints and their messages are removed.",
  notice: "All signed-in teachers can copy this tour with its images, audio, translations, tasks and map including waypoints and messages. Check that you can share the content.",
  saved: "This version is published.", update: "Update library version", view: "Open library",
  published: "Published to the library", withdraw: "Withdraw from library", confirmWithdraw: "Withdraw this tour? Teachers keep any copies they have saved.",
  withdrawn: "Tour withdrawn from the library.", more: "Show more tours", empty: "No tours have been published yet.",
  loading: "Loading…", error: "Could not complete the request. Try again.", changed: "The tour has changed. Reload to use the latest version.",
  incomplete: "Add a title to the tour and each stop. Finish the content, tasks and any puzzle before publishing.",
  access: "Sign in as a teacher to use the tour library.", retry: "Reload", mine: "Published by you", stops: "stops", placement: "Map in your copy",
};
const pt: typeof nb = {
  title: "Atividades ao ar livre", intro: "Encontre um roteiro e adapte-o para sua turma.", publish: "Publicar na biblioteca",
  manage: "Publicar um dos meus roteiros", use: "Usar uma cópia", save: "Salvar em Meu conteúdo", cancel: "Cancelar",
  keep: "Manter os locais", local: "Posicionar os pontos no mapa", localHelp: "A cópia inclui todos os pontos. Os locais, a rota a pé e os avisos com suas mensagens são removidos.",
  notice: "Todos os professores conectados podem copiar o roteiro com imagens, áudio, traduções, tarefas e mapa com avisos e mensagens. Verifique se você pode compartilhar o conteúdo.",
  saved: "Esta versão está publicada.", update: "Atualizar versão publicada", view: "Abrir biblioteca",
  published: "Publicado na biblioteca", withdraw: "Retirar da biblioteca", confirmWithdraw: "Retirar o roteiro? Os professores mantêm as cópias já salvas.",
  withdrawn: "Roteiro retirado da biblioteca.", more: "Ver mais roteiros", empty: "Ainda não há roteiros publicados.",
  loading: "Carregando…", error: "Não foi possível concluir. Tente novamente.", changed: "O roteiro mudou. Recarregue para usar a versão mais recente.",
  incomplete: "Dê um título ao roteiro e a cada ponto. Conclua o conteúdo, as tarefas e o enigma, se houver, antes de publicar.",
  access: "Entre como professor para usar a biblioteca de roteiros.", retry: "Recarregar", mine: "Publicado por você", stops: "pontos", placement: "Mapa da cópia",
};
export const libraryTourCopy = (locale: string) => locale.startsWith("pt") ? pt : locale === "en" ? en : nb;
export function libraryMessage(error: unknown, ui: typeof nb) {
  if (error instanceof Error && error.message === "incomplete") return ui.incomplete;
  if (error instanceof Error && ["changed", "not_found"].includes(error.message)) return ui.changed;
  return ui.error;
}
