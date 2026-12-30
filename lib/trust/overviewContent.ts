import { translated as t, type Translated } from "./schoolFacts";

/** Presentation copy only. Detailed evidence and document revisions stay in schoolFacts/schoolContent. */
export function trustOverviewContent(locale: string) {
  const text = (value: Translated) => t(locale, value);
  return {
    eyebrow: "321school Trust Center",
    title: text(["Trygghet er et arbeid vi gjør hver dag.", "Trust is something we work on every day.", "Confiança se constrói todos os dias."]),
    lead: text(["Vi tar personvern, sikkerhet og ansvarlig KI-bruk på alvor. Her kan du bli kjent med valgene, arbeidet og dokumentasjonen bak 321skole.", "We take privacy, security and responsible AI seriously. Explore the choices, ongoing work and documentation behind 321school.", "Levamos a sério a privacidade, a segurança e o uso responsável da IA. Conheça as escolhas, o trabalho contínuo e a documentação da 321school."]),
    explore: text(["Utforsk temaene", "Explore the topics", "Explore os temas"]),
    documentsAction: text(["Finn dokumentasjonen", "Find the documentation", "Encontre a documentação"]),
    artTitle: text(["Plass til læring. Omtanke for menneskene.", "Room to learn. Care for people.", "Espaço para aprender. Cuidado com as pessoas."]),
    artTags: [text(["Personvern", "Privacy", "Privacidade"]), text(["Sikkerhet", "Security", "Segurança"]), text(["Ansvarlig KI", "Responsible AI", "IA responsável"])],
    privacy: {
      eyebrow: text(["MENNESKENE FØRST", "PEOPLE FIRST", "PESSOAS EM PRIMEIRO LUGAR"]),
      title: text(["Læring med omtanke.", "Learning with care.", "Aprender com cuidado."]),
      body: text(["Elever, lærere og familier skal forstå hvordan opplysninger brukes, hvem som har tilgang, og hvor de kan stille spørsmål.", "Learners, teachers and families should understand how information is used, who can access it and where to ask questions.", "Alunos, professores e famílias devem entender como os dados são usados, quem tem acesso e onde tirar dúvidas."]),
      expand: text(["Hva betyr det i praksis?", "What does this mean in practice?", "O que isso significa na prática?"]),
      expanded: text(["Ved skolebruk har skoleeier ansvaret for behandlingen, og Fjord Service behandler opplysninger innenfor den avtalte rollen. Elever og foresatte kontakter normalt skolen om innsyn, retting og sletting. Egne private kontoer har en separat personvernerklæring.", "For school use, the school owner is responsible for processing and Fjord Service handles data within its agreed role. Learners and parents normally contact the school about access, correction and deletion. Personal private accounts have a separate privacy notice.", "No uso escolar, a mantenedora é responsável pelo tratamento e a Fjord Service trata os dados dentro do papel acordado. Alunos e responsáveis normalmente contatam a escola sobre acesso, correção e exclusão. Contas particulares têm um aviso de privacidade separado."]),
      action: text(["Om personvern i skolen", "About school privacy", "Sobre privacidade escolar"]),
    },
    security: {
      eyebrow: text(["ET LØPENDE ANSVAR", "AN ONGOING RESPONSIBILITY", "UMA RESPONSABILIDADE CONTÍNUA"]),
      title: text(["Sikkerhet blir aldri ferdig.", "Security is never finished.", "Segurança é um trabalho contínuo."]),
      body: text(["Vi følger opp tilgang, filer, sikkerhetskopiering og rutiner. Vi tester, retter og forbedrer løsningen over tid.", "We maintain access controls, files, backups and procedures. We test, fix and improve the service over time.", "Acompanhamos acessos, arquivos, backups e procedimentos. Testamos, corrigimos e aprimoramos o serviço continuamente."]),
      expand: text(["Se arbeidet bak", "See the work behind it", "Conheça o trabalho por trás"]),
      action: text(["Les om sikkerhet og tiltak", "Read about security measures", "Leia sobre as medidas de segurança"]),
    },
    choice: {
      eyebrow: text(["SKOLE OG KOMMUNE", "SCHOOLS AND MUNICIPALITIES", "ESCOLAS E MUNICÍPIOS"]),
      title: text(["Ulike behov. Tydelige valg.", "Different needs. Clear choices.", "Necessidades diferentes. Escolhas claras."]),
      body: text(["Skoleeier skal kunne vurdere funksjoner, dataflyt og rammer før oppstart. Vi tar dialogen om hva som passer deres skole.", "School owners need to assess features, data flows and boundaries before starting. We discuss what fits your school.", "A mantenedora precisa avaliar funções, fluxos de dados e limites antes de começar. Conversamos sobre o que se adapta à sua escola."]),
      expand: text(["Hva kan skolen styre?", "What can the school control?", "O que a escola pode controlar?"]),
      expanded: text(["Skolen og læreren kan slå av den avgrensede KI-hjelpen til elever i Skriveverksted og Podcaststudio. Skolens overordnede sperre går foran lærerens valg. Behov knyttet til lagring, analyse og offentlig deling avklares med skoleeier; særskilte tilpasninger må avtales og testes før de tilbys.", "Schools and teachers can disable limited pupil AI help in the writing and podcast workshops. School-wide restrictions take precedence over teacher choices. Needs around retention, analytics and public sharing are discussed with the school owner; specific adaptations must be agreed and tested before they are offered.", "A escola e o professor podem desativar a ajuda limitada de IA para alunos nas oficinas de escrita e podcast. As restrições da escola prevalecem sobre as escolhas do professor. Retenção, análise e compartilhamento público são discutidos com a mantenedora; adaptações específicas devem ser acordadas e testadas antes de serem oferecidas."]),
      action: text(["Ta en prat om deres behov", "Discuss your needs", "Converse sobre suas necessidades"]),
    },
    ai: {
      eyebrow: text(["ANSVARLIG KI", "RESPONSIBLE AI", "IA RESPONSÁVEL"]),
      title: text(["Støtte til læring. Mennesker har ansvaret.", "Support for learning. People stay responsible.", "Apoio para aprender. A responsabilidade é humana."]),
      body: text(["Læreren kan bruke KI til innhold og forslag. Elever i skolearbeidet har ikke en åpen KI-chat. I Skriveverksted og Podcaststudio kan de få avgrenset hjelp som lærer og skole kan slå av.", "Teachers can use AI for content and suggestions. Pupils do not have an open-ended AI chat in schoolwork. The writing and podcast workshops can offer limited support that teachers and schools can disable.", "Professores podem usar IA para conteúdos e sugestões. No trabalho escolar, alunos não têm um chat aberto de IA. As oficinas de escrita e podcast podem oferecer ajuda limitada que a escola e o professor podem desativar."]),
      expand: text(["Skillet er viktig", "The distinction matters", "A diferença importa"]),
      expanded: text([
        "Oversettelse og ordstøtte kan sende tekst til KI-leverandøren. Vanlig leksjonstekst og oppgavespørsmål i Spaces leses opp med en lokal enhetsstemme når en slik stemme er tilgjengelig. Godkjent lesetrening som «På bordet» kan bruke OpenAI Marin. I Spaces kan den samme godkjente teksten leses på enheten hvis lydtjenesten er utilgjengelig eller generering er slått av. Selve den lokale opplesingen sender ingen tekst til en lydleverandør. Når læreren ber om KI-forslag til tilbakemelding, kan elevsvar inngå. Læreren vurderer forslagene og følger opp eleven.",
        "Translation and vocabulary support can send text to the AI provider. Ordinary lesson text and task questions in Spaces are read aloud with a local device voice where available. Approved reading practice such as “På bordet” can use OpenAI Marin. In Spaces, the same approved text can be read on the device if the audio service is unavailable or generation is turned off. Local read-aloud itself sends no text to a speech provider. Pupil answers may be included when a teacher requests AI feedback suggestions. Teachers assess those suggestions and follow up with learners.",
        "Tradução e apoio de vocabulário podem enviar texto ao fornecedor de IA. Textos comuns de lições e perguntas de atividades no Spaces são lidos por uma voz local do dispositivo, quando disponível. Práticas de leitura aprovadas, como «På bordet», podem usar a voz Marin da OpenAI. No Spaces, o mesmo texto aprovado pode ser lido no dispositivo se o serviço de áudio estiver indisponível ou se a geração estiver desativada. A leitura local em si não envia texto a um fornecedor de voz. Respostas dos alunos podem ser incluídas quando o professor solicita sugestões de feedback por IA. O professor avalia essas sugestões e acompanha o aluno.",
      ]),
      action: text(["Prinsipper for ansvarlig KI", "Responsible AI principles", "Princípios de IA responsável"]),
      regionalProfile: text([
        "Vi klargjør en europeisk KI-profil for utvalgte tekst- og lydfunksjoner. Pernille fra Azure Speech S0 er foreslått for opplesing i Spaces og er prøvd med øvingsdata. Bilag C beskriver regionen og avklaringene om telemetri, support og overføringer før skolebruk.",
        "We are preparing a European AI profile for selected text and audio features. Pernille from Azure Speech S0 is proposed for reading aloud in Spaces and has been tested with synthetic data. Annex C describes the region and the questions about telemetry, support and transfers to resolve before school use.",
        "Estamos preparando um perfil europeu de IA para funções selecionadas de texto e áudio. A voz Pernille do Azure Speech S0 é proposta para leitura em voz alta no Spaces e foi testada com dados sintéticos. O Anexo C descreve a região e os pontos sobre telemetria, suporte e transferências que precisam ser esclarecidos antes do uso escolar.",
      ]),
      regionalProfileAction: text(["Les Bilag C", "Read Annex C", "Leia o Anexo C"]),
    },
    storage: {
      eyebrow: text(["LAGRING OG LEVERANDØRER", "STORAGE AND PROVIDERS", "ARMAZENAMENTO E FORNECEDORES"]),
      title: text(["Vit hvor opplysningene går.", "Know where information goes.", "Saiba para onde vão os dados."]),
      body: text(["Skoleløsningens database og fillager er dokumentert i Belgia. Andre tjenester kan innebære behandling i andre land. Vi beskriver forskjellene.", "The school service’s database and file storage are documented in Belgium. Other services may involve processing in other countries. We explain the differences.", "O banco e o armazenamento de arquivos da solução escolar estão documentados na Bélgica. Outros serviços podem tratar dados em outros países. Explicamos as diferenças."]),
      expand: text(["Lagring er én del av bildet", "Storage is part of the picture", "Armazenamento é parte do cenário"]),
      action: text(["Se leverandøroversikten", "See the provider overview", "Veja os fornecedores"]),
    },
    rights: {
      eyebrow: text(["INNSYN OG RETTIGHETER", "ACCESS AND RIGHTS", "ACESSO E DIREITOS"]),
      title: text(["Spørsmål skal ha en vei videre.", "Questions need a way forward.", "Dúvidas precisam de um caminho."]),
      body: text(["Finn informasjon om innsyn, retting og sletting – og hvem du skal kontakte når du trenger hjelp.", "Find information about access, correction and deletion, and who to contact when you need help.", "Encontre informações sobre acesso, correção e exclusão, e quem contatar quando precisar de ajuda."]),
      action: text(["Se rettigheter og kontaktvei", "See rights and contacts", "Veja direitos e contatos"]),
    },
    docs: {
      eyebrow: text(["FORDYPNING NÅR DU TRENGER DET", "DETAILS WHEN YOU NEED THEM", "DETALHES QUANDO VOCÊ PRECISAR"]),
      title: text(["Åpent om grunnlaget.", "Open about the evidence.", "Transparência sobre os fundamentos."]),
      body: text(["Her finner skoler og kommuner avtaleutkast, leverandøroversikt og vurderingsgrunnlag. Dokumentasjonen viser også hva som må avklares videre.", "Schools and municipalities can find draft agreements, provider information and assessment evidence here, including matters that need further clarification.", "Escolas e municípios encontram minutas, informações de fornecedores e material para avaliação, incluindo pontos que precisam de esclarecimento."]),
      menu: text(["Dokumenter i Trust Center", "Trust Center documents", "Documentos da Central de confiança"]),
      expand: text(["Åpne dokumentoversikten", "Open the document overview", "Abra a lista de documentos"]),
      assessment: text(["Utforsk funksjoner og skolens vurdering", "Explore features and school assessment", "Explore funções e avaliação escolar"]),
      about: text(["Om plattformen og brukergruppene", "About the platform and its users", "Sobre a plataforma e seus usuários"]),
      detail: text(["Avtaler, lagring og innlogging – detaljene", "Agreements, storage and sign-in: the details", "Acordos, armazenamento e acesso: os detalhes"]),
      status: text(["Status for underliggende dokumentasjon", "Status of the underlying documentation", "Situação da documentação de referência"]),
    },
    contact: {
      title: text(["La oss ta spørsmålene sammen.", "Let’s work through your questions.", "Vamos conversar sobre suas dúvidas."]),
      body: text(["Er du skoleeier, lærer, elev eller foresatt? Vi hjelper deg å finne riktig informasjon og avklare behovene deres.", "School owner, teacher, learner or parent? We can help you find the right information and discuss your needs.", "Mantenedora, professor, aluno ou responsável? Ajudamos você a encontrar as informações e esclarecer suas necessidades."]),
      action: text(["Kontakt oss", "Contact us", "Fale conosco"]),
    },
  };
}
