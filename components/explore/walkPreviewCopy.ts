const nb = {
  title: "Prøvegå turen", end: "Avslutt prøvegang", position: "Simulert posisjon", center: "Sentrer på simulert posisjon",
  needsMap: "Plasser alle postene på kartet med minst to ulike plasseringer for å prøvegå turen.",
  simulation: "Simulering uten GPS", speed: "Hastighet", progress: "Fremdrift på ruten",
  start: "Start", pause: "Pause", resume: "Fortsett", restart: "Start på nytt",
  previous: "Forrige post", next: "Neste post", jump: "Hopp til post",
  ready: "Trykk på Start for å følge ruten. Lyden spilles i vanlig tempo.",
  outside: "Posisjonen er utenfor en postsone. Fortsett eller velg en nål i kartet.",
  finished: "Turen er ferdig", paused: "På pause",
};
const en: typeof nb = {
  title: "Test walk", end: "End test walk", position: "Simulated location", center: "Center on simulated location",
  needsMap: "Place all stops on the map at two or more distinct locations to test the walk.",
  simulation: "Simulation without GPS", speed: "Speed", progress: "Route progress",
  start: "Start", pause: "Pause", resume: "Resume", restart: "Restart",
  previous: "Previous stop", next: "Next stop", jump: "Jump to a stop",
  ready: "Select Start to follow the route. Audio plays at normal speed.",
  outside: "The location is outside a stop zone. Continue or choose a pin on the map.",
  finished: "Walk complete", paused: "Paused",
};
const pt: typeof nb = {
  title: "Simular passeio", end: "Encerrar simulação", position: "Posição simulada", center: "Centralizar na posição simulada",
  needsMap: "Coloque todos os pontos no mapa em pelo menos dois locais diferentes para simular o passeio.",
  simulation: "Simulação sem GPS", speed: "Velocidade", progress: "Progresso no roteiro",
  start: "Iniciar", pause: "Pausar", resume: "Continuar", restart: "Recomeçar",
  previous: "Ponto anterior", next: "Próximo ponto", jump: "Ir para o ponto",
  ready: "Clique em Iniciar para seguir o percurso. O áudio toca na velocidade normal.",
  outside: "A posição está fora de uma zona. Continue ou selecione um marcador no mapa.",
  finished: "Passeio concluído", paused: "Em pausa",
};
export function walkPreviewCopy(locale: string) {
  return locale === "nb" ? nb : locale === "pt" ? pt : en;
}
