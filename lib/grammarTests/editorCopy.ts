import type { GrammarFocus } from "./types";

const nb = {
  back: "Ny oppgave", backLabel: "Tilbake", title: "Grammatikk og rettskriving",
  conflict: "Øvingen er endret. Åpne den på nytt før du lagrer.", unavailable: "Funksjonen er ikke tilgjengelig for kontoen nå.", tooLarge: "Forespørselen er for stor. Kort ned innholdet og prøv igjen.", reviewFailed: "Øvingen bestod ikke innholdskontrollen. Prøv igjen med et enklere tema.", quota: "Forbruksgrensen er nådd. Prøv igjen senere.", temporary: "Funksjonen er midlertidig utilgjengelig. Prøv igjen senere.", invalidRequest: "Kontroller innstillingene, setningene og fasiten før du prøver igjen.",
  intro: "Velg språk, område, emne og nivå. Hent et oppgaveark eller lag et med KI, og bruk det på papir eller i Spaces.",
  selection: "1. Velg oppgaveark", settings: "Innstillinger for neste oppgaveark", language: "Øvingsspråk",
  languageHelp: "Øvingsspråket velges uavhengig av språket i plattformen.", pilotHelp: "Portugisisk (Brasil): adjektiv på A1 Start og A1.",
  nb: "Norsk (bokmål)", pt: "Portugisisk (Brasil)", grammar: "Grammatikk", spelling: "Rettskriving", area: "Område", focus: "Emne", level: "Nivå", count: "Antall oppgaver",
  savedSet: "lagret sett", levelHelp: "Nivået gjelder språket i setningene.", preparedHelp: "Hent et ferdig oppgaveark på valgt nivå.", prepared: "Hent oppgaveark",
  aiLegend: "Lag et tematilpasset oppgaveark med KI", topic: "Tema for KI (valgfritt)", topicPlaceholder: "For eksempel bursdag, skole eller arbeid.", generate: "Lag med KI",
  pilotNoAI: "Den første portugisiske versjonen har ferdigark som du kan redigere. KI-generering er ikke tilgjengelig på dette øvingsspråket ennå.",
  opened: "Oppgavearket er åpent. Du kan tilpasse det nedenfor.", newTab: "Lag et nytt oppgaveark i en ny fane", keepDraft: "Det åpne utkastet blir bevart i denne fanen.",
  use: "Bruk øvingen", audio: "Tillat lydstøtte", audioHelp: "Eleven kan høre setningen med pause ved tomrommet. Etter retting kan hele fasitsetningen høres. Valget følger øvingen ved deling til Space. Del øvingen på nytt for å bruke endret lydvalg i Space.",
  invalid: "Kontroller alle setninger, alternativer og fasit før du lagrer eller deler.", save: "Lagre i Mitt innhold", saved: "Lagret i Mitt innhold", share: "Del til Space", autosave: "Lagres automatisk i Mitt innhold ved deling.", preview: "Prøv elevvisningen",
  empty: "Oppgavearket vises her", emptyHelp: "Velg innhold og trykk «Hent oppgaveark» eller «Lag med KI».", emptyNext: "Deretter kan du tilpasse setninger og fasit, skrive ut eller dele digitalt.",
  edit: "2. Tilpass setninger og fasit", tasks: "oppgaver", editHelp: "Endre setningene ved behov. Bruk ___ for tomrommet. Etter egne endringer må du kontrollere at bare ett alternativ passer.",
  worksheetTitle: "Tittel", sentence: "Setning", prompt: "Setning med tomrom", option: "Alternativ", answer: "Riktig svar", emptyOption: "Tomt alternativ", explanation: "Forklaring til fasiten",
  studentView: "Elevvisning", teacherPreview: "Forhåndsvisning for læreren", previewHelp: "Svar her sendes ikke inn.", check: "Rett svarene", retry: "Prøv på nytt",
  checking: "Kontrollerer at setningene har ett riktig svar.", opening: "Åpner settet …", saving: "Lagrer …", seconds: "sekunder", cancel: "Avbryt",
  login: "Logg inn for å lage og lagre øvinger.", accountChanged: "Kontoen er endret. Åpne settet på nytt.", failed: "Kunne ikke fullføre. Prøv igjen.", invalidSet: "Ugyldig sett.", openFailed: "Kunne ikke åpne settet.",
  incomplete: "Generatoren ga en ufullstendig øving. Prøv igjen.", validate: "Kontroller at oppgavearket har 10, 12 eller 15 ulike setninger med ett tomrom, unike alternativer og gyldig fasit.", saveFailed: "Kunne ikke bekrefte lagringen.",
  savedShare: "Lagret i Mitt innhold. Velg et Space for å dele øvingen.", savedNotice: "Lagret i Mitt innhold. Del øvingen til et Space for å få elevens innlevering.", cancelled: "Avbrutt. Du kan prøve igjen.",
  preparedNotice: "Oppgavearket «{title}» er hentet. Tilpass det før du lagrer, skriver ut eller deler.", shared: "Øvingen er delt til Space. Elevene kan nå sende svarene til læreren.", printHelp: "Skriv ut elevark og separat fasit med forklaringer.",
};
type Copy = {[K in keyof typeof nb]: string};
const en: Copy = {
  back: "New activity", backLabel: "Back", title: "Grammar and spelling",
  conflict: "The exercise has changed. Open it again before saving.", unavailable: "This feature is not currently available for this account.", tooLarge: "The request is too large. Shorten the content and try again.", reviewFailed: "The exercise did not pass the content check. Try again with a simpler theme.", quota: "The usage limit has been reached. Try again later.", temporary: "This feature is temporarily unavailable. Try again later.", invalidRequest: "Check the settings, sentences and answer key before trying again.",
  intro: "Choose a language, area, topic and level. Get a worksheet or create one with AI, and use it on paper or in Spaces.",
  selection: "1. Choose a worksheet", settings: "Settings for the next worksheet", language: "Exercise language",
  languageHelp: "The exercise language is independent of the platform language.", pilotHelp: "Brazilian Portuguese: adjectives at A1 Start and A1.",
  nb: "Norwegian (Bokmål)", pt: "Portuguese (Brazil)", grammar: "Grammar", spelling: "Spelling", area: "Area", focus: "Topic", level: "Level", count: "Number of questions",
  savedSet: "saved set", levelHelp: "The level applies to the language of the sentences.", preparedHelp: "Get a prepared worksheet at the selected level.", prepared: "Get worksheet",
  aiLegend: "Create a themed worksheet with AI", topic: "Theme for AI (optional)", topicPlaceholder: "For example, a birthday, school or work.", generate: "Create with AI",
  pilotNoAI: "The first Portuguese version offers prepared worksheets you can edit. AI generation is not yet available in this exercise language.",
  opened: "The worksheet is open. You can edit it below.", newTab: "Create a new worksheet in a new tab", keepDraft: "Your open draft stays in this tab.",
  use: "Use the exercise", audio: "Allow audio support", audioHelp: "Learners can hear the sentence with a pause at the gap. After marking, they can hear the complete correct sentence. This setting follows the exercise when shared to a Space. Share again to apply a changed audio setting in the Space.",
  invalid: "Check all sentences, options and answers before saving or sharing.", save: "Save to My content", saved: "Saved to My content", share: "Share to Space", autosave: "Automatically saved to My content when sharing.", preview: "Try learner view",
  empty: "Your worksheet appears here", emptyHelp: "Choose content and click “Get worksheet” or “Create with AI”.", emptyNext: "Then edit the sentences and answers, print or share digitally.",
  edit: "2. Edit sentences and answers", tasks: "questions", editHelp: "Edit sentences as needed. Use ___ for the gap. After editing, check that only one option fits.",
  worksheetTitle: "Title", sentence: "Sentence", prompt: "Sentence with a gap", option: "Option", answer: "Correct answer", emptyOption: "Empty option", explanation: "Answer explanation",
  studentView: "Learner view", teacherPreview: "Teacher preview", previewHelp: "Answers here are not submitted.", check: "Check answers", retry: "Try again",
  checking: "Checking that each sentence has one correct answer.", opening: "Opening set …", saving: "Saving …", seconds: "seconds", cancel: "Cancel",
  login: "Sign in to create and save exercises.", accountChanged: "The account has changed. Open the set again.", failed: "Could not complete the request. Try again.", invalidSet: "Invalid set.", openFailed: "Could not open the set.",
  incomplete: "The generator returned an incomplete exercise. Try again.", validate: "Check that the worksheet has 10, 12 or 15 different sentences with one gap, unique options and a valid answer key.", saveFailed: "Could not confirm the save.",
  savedShare: "Saved to My content. Choose a Space to share the exercise.", savedNotice: "Saved to My content. Share to a Space to receive learners’ submissions.", cancelled: "Cancelled. You can try again.",
  preparedNotice: "Worksheet “{title}” is ready. Edit it before saving, printing or sharing.", shared: "The exercise is shared to the Space. Learners can now submit their answers to the teacher.", printHelp: "Print learner sheets and a separate answer key with explanations.",
};
const pt: Copy = {
  back: "Nova atividade", backLabel: "Voltar", title: "Gramática e ortografia",
  conflict: "A atividade foi alterada. Abra novamente antes de salvar.", unavailable: "Esta função não está disponível para esta conta no momento.", tooLarge: "A solicitação é muito grande. Reduza o conteúdo e tente novamente.", reviewFailed: "A atividade não passou pela revisão de conteúdo. Tente novamente com um tema mais simples.", quota: "O limite de uso foi atingido. Tente novamente mais tarde.", temporary: "Esta função está temporariamente indisponível. Tente novamente mais tarde.", invalidRequest: "Confira as configurações, as frases e o gabarito antes de tentar novamente.",
  intro: "Escolha o idioma, a área, o assunto e o nível. Abra uma folha de atividades ou crie uma com IA para usar no papel ou no Spaces.",
  selection: "1. Escolha a folha de atividades", settings: "Configurações da próxima folha", language: "Idioma da atividade",
  languageHelp: "O idioma da atividade é independente do idioma da plataforma.", pilotHelp: "Português (Brasil): adjetivos nos níveis A1 Inicial e A1.",
  nb: "Norueguês (Bokmål)", pt: "Português (Brasil)", grammar: "Gramática", spelling: "Ortografia", area: "Área", focus: "Assunto", level: "Nível", count: "Número de questões",
  savedSet: "atividade salva", levelHelp: "O nível se refere à linguagem das frases.", preparedHelp: "Abra uma folha pronta no nível escolhido.", prepared: "Abrir folha de atividades",
  aiLegend: "Crie uma folha temática com IA", topic: "Tema para IA (opcional)", topicPlaceholder: "Por exemplo, aniversário, escola ou trabalho.", generate: "Criar com IA",
  pilotNoAI: "A primeira versão em português oferece folhas prontas que você pode editar. A geração com IA ainda não está disponível neste idioma de atividade.",
  opened: "A folha está aberta. Você pode editá-la abaixo.", newTab: "Criar uma nova folha em outra aba", keepDraft: "O rascunho aberto permanece nesta aba.",
  use: "Usar a atividade", audio: "Permitir apoio de áudio", audioHelp: "O aluno pode ouvir a frase com uma pausa na lacuna. Após a correção, pode ouvir a frase completa com a resposta correta. Esta opção acompanha a atividade ao compartilhar no Space. Compartilhe novamente para aplicar uma alteração de áudio no Space.",
  invalid: "Confira todas as frases, alternativas e respostas antes de salvar ou compartilhar.", save: "Salvar em Meus conteúdos", saved: "Salvo em Meus conteúdos", share: "Compartilhar no Space", autosave: "A atividade é salva automaticamente em Meus conteúdos ao compartilhar.", preview: "Testar a visão do aluno",
  empty: "A folha de atividades aparecerá aqui", emptyHelp: "Escolha o conteúdo e clique em “Abrir folha de atividades” ou “Criar com IA”.", emptyNext: "Depois, edite as frases e o gabarito, imprima ou compartilhe digitalmente.",
  edit: "2. Edite as frases e o gabarito", tasks: "questões", editHelp: "Edite as frases se necessário. Use ___ para a lacuna. Após editar, confira se apenas uma alternativa é correta.",
  worksheetTitle: "Título", sentence: "Frase", prompt: "Frase com lacuna", option: "Alternativa", answer: "Resposta correta", emptyOption: "Alternativa vazia", explanation: "Explicação da resposta",
  studentView: "Visão do aluno", teacherPreview: "Prévia para o professor", previewHelp: "As respostas aqui não são enviadas.", check: "Corrigir respostas", retry: "Tentar novamente",
  checking: "Verificando se cada frase tem uma única resposta correta.", opening: "Abrindo atividade …", saving: "Salvando …", seconds: "segundos", cancel: "Cancelar",
  login: "Entre na sua conta para criar e salvar atividades.", accountChanged: "A conta mudou. Abra a atividade novamente.", failed: "Não foi possível concluir. Tente novamente.", invalidSet: "Atividade inválida.", openFailed: "Não foi possível abrir a atividade.",
  incomplete: "O gerador retornou uma atividade incompleta. Tente novamente.", validate: "Confira se a folha tem 10, 12 ou 15 frases diferentes com uma lacuna, alternativas distintas e um gabarito válido.", saveFailed: "Não foi possível confirmar o salvamento.",
  savedShare: "Salvo em Meus conteúdos. Escolha um Space para compartilhar a atividade.", savedNotice: "Salvo em Meus conteúdos. Compartilhe em um Space para receber as respostas dos alunos.", cancelled: "Cancelado. Você pode tentar novamente.",
  preparedNotice: "A folha “{title}” está pronta. Edite antes de salvar, imprimir ou compartilhar.", shared: "A atividade foi compartilhada no Space. Os alunos já podem enviar as respostas ao professor.", printHelp: "Imprima a folha do aluno e um gabarito separado com explicações.",
};
export function getGrammarEditorCopy(locale: string): Copy { return locale === "en" ? en : locale === "pt" || locale === "pt-BR" ? pt : nb; }
export function grammarEditorRequestError(status: number, locale: string, serverMessage: unknown) {
  const copy=getGrammarEditorCopy(locale);
  if(locale!=="en"&&locale!=="pt"&&locale!=="pt-BR"&&typeof serverMessage==="string")return serverMessage;
  const messages: Record<number,string>={400:copy.invalidRequest,401:copy.login,403:copy.unavailable,404:copy.openFailed,409:copy.conflict,413:copy.tooLarge,422:copy.reviewFailed,429:copy.quota,503:copy.temporary,504:copy.temporary};
  return messages[status]??copy.failed;
}
export function editorLanguageLabel(language: string, locale: string) { const copy=getGrammarEditorCopy(locale); return language === "pt-BR" ? copy.pt : copy.nb; }
export function editorLevelLabel(level: string, locale: string) { return level === "A1Start" ? (locale === "pt" || locale === "pt-BR" ? "A1 Inicial" : "A1 Start") : level; }
export function editorFocusLabel(focus: GrammarFocus, language: string, locale: string) {
  const labels: Record<string, Record<GrammarFocus,string>> = {
    nb: {og_aa:"Og eller å",den_det:"Den eller det",verb:"Riktig form av verbet",noun:"Riktig form av substantivet",adjective:"Riktig form av adjektivet",mixed_words:"Blandet ordvalg: og/å og den/det"},
    en: {og_aa:"Og or å (Norwegian)",den_det:"Den or det (Norwegian)",verb:"Correct verb form",noun:"Correct noun form",adjective:"Correct adjective form",mixed_words:"Mixed word choice: og/å and den/det"},
    pt: {og_aa:"Og ou å (norueguês)",den_det:"Den ou det (norueguês)",verb:"Forma correta do verbo",noun:"Forma correta do substantivo",adjective:"Forma correta do adjetivo",mixed_words:"Escolha de palavras: og/å e den/det"},
  };
  if(language === "pt-BR" && focus === "adjective")return locale === "en" ? "Adjectives – gender and number" : locale === "pt" || locale === "pt-BR" ? "Adjetivos – gênero e número" : "Adjektiv – kjønn og tall";
  return labels[locale === "en" ? "en" : locale === "pt" || locale === "pt-BR" ? "pt" : "nb"][focus];
}
