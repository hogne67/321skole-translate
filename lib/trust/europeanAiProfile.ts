import type { Translated } from "./schoolFacts";

export const europeanAiProfile = {
  agreement: [
    "Microsoft Ireland Operations Limited er foreslått underdatabehandler for den europeiske KI-profilen. Fjord Services Microsoft Customer Agreement omfatter Microsofts databehandlertillegg og produktvilkår.",
    "Microsoft Ireland Operations Limited is the proposed sub-processor for the European AI profile. Fjord Service’s Microsoft Customer Agreement includes Microsoft’s Data Protection Addendum and Product Terms.",
    "A Microsoft Ireland Operations Limited é a suboperadora proposta para o perfil europeu de IA. O Microsoft Customer Agreement da Fjord Service inclui o aditivo de proteção de dados e os termos de produto da Microsoft.",
  ],
  speech: [
    "Azure Speech bruker standard sanntidssyntese i Norway East. Microsoft oppgir at teksten og lydsvaret ikke beholdes av talesyntesetjenesten.",
    "Azure Speech uses standard real-time synthesis in Norway East. Microsoft states that the speech synthesis service does not retain the text or the returned audio.",
    "O Azure Speech usa síntese padrão em tempo real na região Norway East. A Microsoft informa que o serviço de síntese de fala não retém o texto nem o áudio gerado.",
  ],
  text: [
    "Azure OpenAI i Microsoft Foundry behandler tekstforespørsler i EU Data Zone med ressurs i Sweden Central. Modellbehandling kan skje i andre EU-land i datasonen. Profilen forutsetter store:false for Responses.",
    "Azure OpenAI in Microsoft Foundry processes text requests in the EU Data Zone, with the resource in Sweden Central. Model processing may take place in other EU countries in the data zone. The profile requires store:false for Responses.",
    "O Azure OpenAI no Microsoft Foundry processa solicitações de texto na EU Data Zone, com o recurso em Sweden Central. O processamento pelo modelo pode ocorrer em outros países da UE na zona de dados. O perfil exige store:false para Responses.",
  ],
  speechTrial: [
    "To nye Pernille-opptak fra Azure Speech S0 er generert fra øvingstekst og avspilt. Bruksrett og dataflyt for den avtalte skolebruken skal dokumenteres før aktivering.",
    "Two new Pernille recordings from Azure Speech S0 were generated from synthetic text and played. Output usage rights and data flows for the agreed school use must be documented before activation.",
    "Duas novas gravações da voz Pernille foram geradas com texto sintético no Azure Speech S0 e reproduzidas. Os direitos de uso do áudio e o fluxo de dados para o uso escolar acordado devem ser documentados antes da ativação.",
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
