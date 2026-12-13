const nb = {
  heading: "Turoppdrag", backRoom: "Til rommet", backTasks: "Til turoppdragene", backTask: "Til oppdraget",
  create: "Tildel turoppdrag", title: "Oppdragstittel", instructions: "Instruksjon til elevene",
  attach: "Legg ved lærerens turfil (valgfritt)", remove: "Fjern eksempel", example: "Se lærerens guide", hideExample: "Skjul lærerens guide",
  empty: "Det er ingen turoppdrag i rommet ennå.", submissions: "Innleverte turer", sharedGuides: "Guider delt i rommet",
  noneSubmitted: "Ingen turer er levert ennå.", noneShared: "Ingen elevguider er delt ennå.",
  loading: "Åpner turoppdrag …", closed: "Rommet er skrivebeskyttet.", noAccess: "Du har ikke tilgang til dette turoppdraget.",
  unavailable: "Kunne ikke åpne eller lagre turoppdraget.", conflict: "Arbeidet er endret i en annen økt. Åpne oppdraget på nytt før du prøver igjen.",
  invalidGuide: "Sjekk at turen har tittel, og at hver post har tittel og tekst eller en ledetråd.",
  media: "Lærerens eksempel kan inneholde tekst, kartpunkter og gåter. Fjern bilder og lyd fra turfilen.",
  allowImage: "Tillat elevbilder", allowAudio: "Tillat elevopptak og lydfiler", mediaSaveError: "Bildet eller lyden kunne ikke lagres. Kontroller filen og prøv igjen.",
  invalidFile: "Turen kunne ikke leses. Velg en gyldig 321explore-turfil.",
  instructionsHint: "Lag poster med tekst og velg hvor de skal ligge. Utkastet er synlig for deg frem til du leverer.",
  save: "Lagre utkast", saved: "Utkastet er lagret.", submit: "Lever til læreren",
  draft: "Utkast", submitted: "Levert til lærer", shared: "Delt i rommet",
  share: "Del guiden i rommet", unshare: "Trekk tilbake delingen", return: "Be om ny redigering",
  own: "Din guide", pupil: "Elevguide",
};

type Copy = typeof nb;
const en: Copy = {
  heading: "Guide activities", backRoom: "Back to the room", backTasks: "Back to guide activities", backTask: "Back to the activity",
  create: "Assign a guide activity", title: "Activity title", instructions: "Instructions for students",
  attach: "Attach a teacher guide file (optional)", remove: "Remove example", example: "View the teacher guide", hideExample: "Hide the teacher guide",
  empty: "There are no guide activities in this room yet.", submissions: "Submitted guides", sharedGuides: "Guides shared in this room",
  noneSubmitted: "No guides have been submitted yet.", noneShared: "No student guides have been shared yet.",
  loading: "Opening guide activities…", closed: "The room is read-only.", noAccess: "You don't have access to this guide activity.",
  unavailable: "The guide activity could not be opened or saved.", conflict: "The work changed in another session. Reopen the activity and try again.",
  invalidGuide: "Give the guide a title. Each stop needs a title and text or a clue.",
  media: "The teacher example supports text, map points and clues. Remove images and audio from the guide file.",
  allowImage: "Allow student images", allowAudio: "Allow student recordings and audio files", mediaSaveError: "The image or audio could not be saved. Check the file and try again.",
  invalidFile: "Choose a valid 321explore guide file.",
  instructionsHint: "Write your stops and choose their locations. Your draft is visible to you until you submit it.",
  save: "Save draft", saved: "Draft saved.", submit: "Submit to the teacher",
  draft: "Draft", submitted: "Submitted to the teacher", shared: "Shared in the room",
  share: "Share the guide in this room", unshare: "Stop sharing the guide", return: "Return for editing",
  own: "Your guide", pupil: "Student guide",
};
const pt: Copy = {
  heading: "Atividades de roteiro", backRoom: "Voltar à sala", backTasks: "Voltar às atividades", backTask: "Voltar à atividade",
  create: "Atribuir atividade", title: "Título da atividade", instructions: "Instruções para os alunos",
  attach: "Anexar roteiro do professor (opcional)", remove: "Remover exemplo", example: "Ver o guia do professor", hideExample: "Ocultar o guia do professor",
  empty: "Ainda não há atividades nesta sala.", submissions: "Roteiros enviados", sharedGuides: "Guias compartilhados na sala",
  noneSubmitted: "Ainda não há roteiros enviados.", noneShared: "Nenhum roteiro de aluno foi compartilhado.",
  loading: "Abrindo atividades…", closed: "A sala está em modo de leitura.", noAccess: "Você não tem acesso a esta atividade.",
  unavailable: "Não foi possível abrir ou salvar a atividade.", conflict: "O trabalho mudou em outra sessão. Reabra a atividade e tente novamente.",
  invalidGuide: "Dê um título ao roteiro. Cada ponto precisa de título e texto ou uma pista.",
  media: "O exemplo do professor aceita texto, pontos no mapa e pistas. Remova as imagens e o áudio do arquivo.",
  allowImage: "Permitir imagens dos alunos", allowAudio: "Permitir gravações e áudios dos alunos", mediaSaveError: "Não foi possível salvar a imagem ou o áudio. Confira o arquivo e tente novamente.",
  invalidFile: "Escolha um arquivo 321explore válido.",
  instructionsHint: "Escreva os pontos e escolha as localizações. Só você vê seu rascunho até enviá-lo.",
  save: "Salvar rascunho", saved: "Rascunho salvo.", submit: "Enviar ao professor",
  draft: "Rascunho", submitted: "Enviado ao professor", shared: "Compartilhado na sala",
  share: "Compartilhar o guia na sala", unshare: "Parar de compartilhar", return: "Devolver para edição",
  own: "Seu guia", pupil: "Guia do aluno",
};

export function spaceExploreCopy(locale: string) {
  return locale === "nb" ? nb : locale === "pt" ? pt : en;
}
