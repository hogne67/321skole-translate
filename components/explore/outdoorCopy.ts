const nb = {
  title: "Uteaktiviteter", intro: "Gjør nærmiljøet til et klasserom.",
  teacherOnly: "Åpne Uteaktiviteter med en lærerkonto.", backTools: "Alle verktøy",
  builder: "Turbygger", builderIntro: "Lag en audioguide eller natursti med kart, bilder, lyd og oppgaver.",
  make: "Lag en tur", taskIntro: "La elevene lage egne turer og audioguider. Følg arbeidet og se innleveringene i Spaces.",
  assign: "Lag et oppdrag", rooms: "Velg et rom for å lage et turoppdrag eller følge elevenes arbeid.",
  newTour: "Lag en ny tur", start: "Hvordan vil du starte?",
  steps: [
    ["Planlegg turen", "Velg sted, tema og nivå."],
    ["Lag poster", "Legg til manus, bilder og kartpunkter."],
    ["Gjør turen klar", "Oversett, lag lyd, test og del."],
  ],
  manual: "Lag turen selv", manualInfo: "Start med en tom tur og legg til dine egne poster.",
  ai: "Planlegg med KI", aiInfo: "Få forslag til poster og manus ut fra sted, tema og nivå.",
  recent: "Siste utkast", more: "Flere valg", save: "Lagre", saveCopy: "Lagre som kopi", copy: "Kopi av",
  preview: "Forhåndsvis", edit: "Rediger", share: "Del i Spaces", new: "Ny tur",
  stops: "poster", stop: "post", languages: "språk", language: "språk", all: "Alle uteaktiviteter",
};

type OutdoorCopy = typeof nb;
const en: OutdoorCopy = {
  title: "Outdoor activities", intro: "Turn your local area into a classroom.",
  teacherOnly: "Open Outdoor activities with a teacher account.", backTools: "All tools",
  builder: "Tour builder", builderIntro: "Create an audio guide or nature trail with a map, photos, audio and tasks.",
  make: "Create a tour", taskIntro: "Let students create their own tours and audio guides. Track their progress and see submissions in Spaces.",
  assign: "Create an assignment", rooms: "Choose a space to create a tour assignment or follow student progress.",
  newTour: "Create a new tour", start: "How would you like to start?",
  steps: [
    ["Plan the tour", "Choose a place, topic and level."],
    ["Create stops", "Add scripts, photos and pins on the map."],
    ["Finish the tour", "Translate, add audio, test and share."],
  ],
  manual: "Build it yourself", manualInfo: "Start with a blank tour and add your own stops.",
  ai: "Plan with AI", aiInfo: "Get stop and script suggestions based on the place, topic and level.",
  recent: "Recent drafts", more: "More options", save: "Save", saveCopy: "Save a copy", copy: "Copy of",
  preview: "Preview", edit: "Edit", share: "Share in Spaces", new: "New tour",
  stops: "stops", stop: "stop", languages: "languages", language: "language", all: "All outdoor activities",
};

const pt: OutdoorCopy = {
  title: "Atividades ao ar livre", intro: "Transforme a sua região em uma sala de aula.",
  teacherOnly: "Abra as atividades ao ar livre com uma conta de professor.", backTools: "Todas as ferramentas",
  builder: "Criador de roteiros", builderIntro: "Crie um audioguia ou uma trilha com mapa, fotos, áudio e tarefas.",
  make: "Criar roteiro", taskIntro: "Convide os alunos a criar roteiros e audioguias. Acompanhe o progresso e veja as entregas no Spaces.",
  assign: "Criar atividade", rooms: "Escolha uma sala para criar uma atividade ou acompanhar o trabalho dos alunos.",
  newTour: "Criar um roteiro", start: "Como você quer começar?",
  steps: [
    ["Planeje o roteiro", "Escolha o lugar, o tema e o nível."],
    ["Crie os pontos", "Adicione textos, fotos e locais no mapa."],
    ["Finalize o roteiro", "Traduza, gere áudio, teste e compartilhe."],
  ],
  manual: "Criar por conta própria", manualInfo: "Comece do zero e adicione seus próprios pontos.",
  ai: "Planejar com IA", aiInfo: "Receba sugestões de pontos e textos com base no lugar, no tema e no nível.",
  recent: "Rascunhos recentes", more: "Mais opções", save: "Salvar", saveCopy: "Salvar uma cópia", copy: "Cópia de",
  preview: "Pré-visualizar", edit: "Editar", share: "Compartilhar no Spaces", new: "Novo roteiro",
  stops: "pontos", stop: "ponto", languages: "idiomas", language: "idioma", all: "Todas as atividades ao ar livre",
};

export function outdoorCopy(locale: string) {
  return locale === "nb" ? nb : locale === "pt" ? pt : en;
}
