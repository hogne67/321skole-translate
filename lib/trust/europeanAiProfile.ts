import type { Translated } from "./schoolFacts";

export const europeanAiProfile = {
  agreement: [
    "Microsoft Ireland Operations Limited er foreslått underdatabehandler for den europeiske KI-profilen. Fjord Services Microsoft Customer Agreement omfatter Microsofts databehandlertillegg og produktvilkår.",
    "Microsoft Ireland Operations Limited is the proposed sub-processor for the European AI profile. Fjord Service’s Microsoft Customer Agreement includes Microsoft’s Data Protection Addendum and Product Terms.",
    "A Microsoft Ireland Operations Limited é a suboperadora proposta para o perfil europeu de IA. O Microsoft Customer Agreement da Fjord Service inclui o aditivo de proteção de dados e os termos de produto da Microsoft.",
  ],
  speech: [
    "Den foreslåtte lydprofilen bruker Azure Speech S0 med standardstemmen Pernille for opplesing av godkjent leksjonstekst og spørsmål i Spaces. Ressursen ligger i Norway East. Microsoft Support opplyser at talesyntesen normalt skjer i ressursregionen. Eksklusiv behandling i Norway East er ikke garantert.",
    "The proposed audio profile uses Azure Speech S0 with the prebuilt Pernille voice to read approved lesson text and questions aloud in Spaces. The resource is in Norway East. Microsoft Support states that speech synthesis is normally processed in the resource region. Exclusive processing in Norway East is not guaranteed.",
    "O perfil de áudio proposto usa o Azure Speech S0 com a voz predefinida Pernille para ler em voz alta textos de aulas e perguntas aprovados no Spaces. O recurso fica em Norway East. O suporte da Microsoft informa que a síntese de fala normalmente é processada na região do recurso. O processamento exclusivo em Norway East não é garantido.",
  ],
  speechGeography: [
    "Microsoft Support opplyser at nettverkstrafikk i enkelte tilfeller kan rutes utenfor EU Data Boundary. Det gjenstår å avklare hvilke data og land som kan berøres, og om det finnes geografiske unntak for selve talesyntesen.",
    "Microsoft Support states that network traffic may in some cases be routed outside the EU Data Boundary. The data and countries that could be affected and any geographic exceptions for speech synthesis itself remain to be clarified.",
    "O suporte da Microsoft informa que, em alguns casos, o tráfego de rede pode ser roteado fora do EU Data Boundary. Ainda é preciso esclarecer quais dados e países podem estar envolvidos e se há exceções geográficas para a própria síntese de fala.",
  ],
  speechRetention: [
    "Microsoft oppgir at talesyntesetjenesten ved standard sanntidssyntese ikke lagrer manuset eller lydsvaret. I den foreslåtte flyten lagrer 321school ferdige MP3-filer privat og skoleavgrenset i Belgia.",
    "Microsoft states that the speech service does not retain the script or the returned audio during standard real-time synthesis. In the proposed workflow, 321school stores the resulting MP3 files privately in Belgium, with access limited to the school.",
    "A Microsoft informa que o serviço de síntese de fala não armazena o texto nem o áudio retornado na síntese padrão em tempo real. No fluxo proposto, o 321school armazena os arquivos MP3 em ambiente privado na Bélgica, com acesso limitado à escola.",
  ],
  speechSupport: [
    "Azure Resource Manager viser Global som datagrense på tenantnivå. Basic er dokumentert for én supportsak. For skoleprofilen gjenstår avklaring av telemetri, logger og oppbevaring, eventuell bruk av innhold til modelltrening eller menneskelig gjennomgang, supportdekning, fjernaksess, underdatabehandlere, berørte land og grunnlag for eventuelle overføringer.",
    "Azure Resource Manager shows Global as the tenant-level data boundary. Basic is documented for one support case. For the school profile, telemetry, logs and retention, any use of content for training or human review, support coverage, remote access, sub-processors, countries involved and the basis for any transfers remain to be clarified.",
    "O Azure Resource Manager mostra Global como limite de dados no nível do tenant. O suporte Basic está documentado para um chamado. Para o perfil escolar, ainda é preciso esclarecer telemetria, registros e prazos de retenção, eventual uso de conteúdo para treinamento ou revisão humana, cobertura de suporte, acesso remoto, suboperadores, países envolvidos e o fundamento de eventuais transferências.",
  ],
  text: [
    "Azure OpenAI i Microsoft Foundry behandler tekstforespørsler i EU Data Zone med ressurs i Sweden Central. Modellbehandling kan skje i andre EU-land i datasonen. Profilen forutsetter store:false for Responses.",
    "Azure OpenAI in Microsoft Foundry processes text requests in the EU Data Zone, with the resource in Sweden Central. Model processing may take place in other EU countries in the data zone. The profile requires store:false for Responses.",
    "O Azure OpenAI no Microsoft Foundry processa solicitações de texto na EU Data Zone, com o recurso em Sweden Central. O processamento pelo modelo pode ocorrer em outros países da UE na zona de dados. O perfil exige store:false para Responses.",
  ],
  speechTrial: [
    "To Pernille-opptak fra Azure Speech S0 ble generert fra øvingstekst og avspilt. Manusrettigheter og vilkår for lagring, gjenbruk og avspilling av MP3 i Spaces gjenstår å dokumentere for den avtalte skolebruken. Skoledata avventer skoleeiers godkjenning og teknisk verifikasjon.",
    "Two Pernille recordings from Azure Speech S0 were generated from synthetic text and played. Rights to use the scripts and terms for storing, reusing and playing MP3 files in Spaces must be documented for the agreed school use. Use with school data requires the school owner’s approval and technical verification.",
    "Duas gravações da voz Pernille foram geradas com texto sintético no Azure Speech S0 e reproduzidas. Para o uso escolar acordado, ainda é preciso documentar os direitos sobre os textos e as condições de armazenamento, reutilização e reprodução dos arquivos MP3 no Spaces. O uso de dados escolares depende da aprovação da mantenedora e de verificação técnica.",
  ],
  textTrial: [
    "Azure OpenAI er prøvd med syntetisk tekst. Oppbevaringstid ved misbruksgjennomgang og status for Modified Abuse Monitoring skal bekreftes for den aktuelle ressursen og modellen før skolebruk.",
    "Azure OpenAI has been tested with synthetic text. The retention period for abuse review and the status of Modified Abuse Monitoring must be confirmed for the specific resource and model before school use.",
    "O Azure OpenAI foi testado com texto sintético. Antes do uso escolar, é preciso confirmar o prazo de retenção para análise de abuso e a situação do Modified Abuse Monitoring para o recurso e o modelo em questão.",
  ],
  approval: [
    "Før aktivering må support og fjernaksess, relevante underdatabehandlere og grunnlaget for eventuelle overføringer avklares. Skoleeier skal godkjenne hvilke funksjoner og datatyper profilen omfatter og hvordan leverandøren behandler dem.",
    "Before activation, support and remote access, relevant sub-processors and the basis for any transfers must be clarified. The school owner must approve which features and data types the profile covers and how the provider processes them.",
    "Antes da ativação, é preciso esclarecer o suporte e o acesso remoto, os suboperadores relevantes e o fundamento de eventuais transferências. A mantenedora deve aprovar quais funções e tipos de dados o perfil abrange e como o fornecedor os trata.",
  ],
  retentionReference: [
    "Bilag D beskriver den foreslåtte private lydlagringen og oppfølgingen av sletting. Frister og etterkontroll for skolebruk skal avtales.",
    "Annex D describes the proposed private audio storage and deletion follow-up. Retention periods and follow-up checks must be agreed for school use.",
    "O Anexo D descreve o armazenamento privado de áudio proposto e o acompanhamento da exclusão. Os prazos de retenção e as verificações posteriores devem ser acordados para o uso escolar.",
  ],
  retention: [
    "I den foreslåtte lydflyten lagrer 321school lyd privat og skoleavgrenset i Belgia. I søppelbøtta beholdes lydfilen, mens avspilling og ny generering er sperret. Ved varig sletting ryddes lydfiler og tilhørende køjobber når siste gyldige referanse er borte. Dette er prøvd lokalt med øvingsdata. Fristene for søppelbøtta, opprydding og sikkerhetskopier eller andre restkopier skal avtales sammen med etterkontrollen.",
    "In the proposed audio workflow, 321school stores audio privately in Belgium with access scoped to the school. Audio files are retained in the trash, with playback and new generation blocked. After permanent deletion, audio files and related queue jobs are removed when the last valid reference is gone. This was tested locally with synthetic data. The time limits for trash, cleanup, backups and other remaining copies must be agreed along with the follow-up checks.",
    "No fluxo de áudio proposto, o 321school armazena o áudio de forma privada na Bélgica, com acesso limitado à escola. Os arquivos ficam na lixeira, com reprodução e nova geração bloqueadas. Após a exclusão definitiva, os arquivos e as tarefas associadas na fila são removidos quando a última referência válida deixa de existir. Isso foi testado localmente com dados sintéticos. Os prazos para a lixeira, a limpeza, os backups e outras cópias remanescentes devem ser acordados com as verificações posteriores.",
  ],
} satisfies Record<string, Translated>;
