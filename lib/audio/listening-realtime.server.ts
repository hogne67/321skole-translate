import "server-only";
import { setImmediate } from "node:timers/promises";
import { Mp3Encoder } from "@breezystack/lamejs";
import { MAX_LISTENING_AUDIO_BYTES } from "@/lib/listeningTests/types";
import { InvalidRealtimeAudioError, isLocalDemoEmulator, readRealtimeClip, realtimeVoice } from "./realtime-reading-speech.server";

const sampleRate = 24_000;
const bitrateKbps = 128;
const samplesPerFrame = 1_152;
const bytesPerSample = 2;
const maxPcmBytes = Math.floor(MAX_LISTENING_AUDIO_BYTES * sampleRate * bytesPerSample / (bitrateKbps * 125));
const singleRecordingLimit = 1800;
const sectionTarget = 850;
const parallelSections = 2;
const sectionPause = Buffer.alloc(sampleRate * bytesPerSample / 4);

const listeningInstructions = {
  nb: {
    script: "Les hele manuset ordrett én gang på naturlig norsk bokmål. Start rett på teksten. " +
      "Bruk én tydelig stemme med naturlige setningspauser. Ta en kort pause etter et innledende spørsmål. " +
      "Begynn med manusets første ord uten hilsen eller bekreftelse. Bevar alle ordene og uttal lånord naturlig på norsk. " +
      "Les også spørsmål og instruksjoner som del av manuset. " +
      "Unngå å svare, forkorte, legge til ord, gjenta, oversette eller bruke lydeffekter.",
    slow: "Les rolig. Artikuler alle stavelsene i nøkkelord i spørsmål og svar, med naturlig trykk og god flyt.",
  },
  en: {
    script: "Read the entire script verbatim once in natural English. Begin with the first word and continue through the last word. " +
      "Use one clear voice with natural sentence pauses and a brief pause after an opening question. " +
      "Read questions and directions as part of the script. Do not answer, shorten, add, repeat, translate, or use sound effects.",
    slow: "Read at an unhurried pace. Articulate key words clearly with natural stress and rhythm.",
  },
  "pt-BR": {
    script: "Leia o roteiro inteiro, palavra por palavra, uma só vez, em português natural do Brasil. " +
      "A primeira fala deve ser exatamente o início do roteiro. Comece direto pelo texto e leia até a última palavra. " +
      "Não faça saudação, confirmação ou anúncio da leitura, como «certo» ou «vou ler». " +
      "Use uma voz clara, com pausas naturais entre as frases e uma breve pausa após uma pergunta inicial. " +
      "Leia perguntas e instruções como parte do roteiro. Não responda, resuma, acrescente, repita, traduza ou use efeitos sonoros.",
    slow: "Leia com calma. Articule bem as palavras-chave, mantendo o ritmo e a entonação naturais.",
  },
} as const;

type ListeningRealtimeLanguage = keyof typeof listeningInstructions;

export function listeningRealtimeLanguage(projectId: string | undefined, code: string): ListeningRealtimeLanguage | undefined {
  if (!Object.hasOwn(listeningInstructions, code)) return;
  const language = code as ListeningRealtimeLanguage;
  if (process.env.NODE_ENV === "production") {
    const enabled = language === "nb"
      ? process.env.LISTENING_REALTIME_BOKMAL === "true"
      : process.env.LISTENING_REALTIME_LANGUAGES?.split(",").some(value => value.trim() === language);
    return enabled ? language : undefined;
  }
  if (process.env.LOCAL_LISTENING_REALTIME === "true" && isLocalDemoEmulator(projectId)) return language;
}

export function splitListeningManuscript(script: string): string[] {
  let remaining = script.trim();
  if (remaining.length <= singleRecordingLimit) return [remaining];

  const sections: string[] = [];
  while (remaining.length > sectionTarget) {
    const prefix = remaining.slice(0, sectionTarget + 1);
    const paragraph = [...prefix.matchAll(/\r?\n[^\S\r\n]*\r?\n/gu)].at(-1)?.index;
    const sentence = [...prefix.matchAll(/(?<=[.!?…])\s+/gu)].at(-1)?.index;
    const word = [...prefix.matchAll(/\s+/gu)].at(-1)?.index;
    const nextSpace = remaining.search(/\s/u);
    const boundary = paragraph ?? sentence ?? word ?? (nextSpace === -1 ? remaining.length : nextSpace);
    sections.push(remaining.slice(0, boundary).trimEnd());
    remaining = remaining.slice(boundary).trimStart();
  }
  if (remaining) sections.push(remaining);
  return sections;
}

async function readListeningPcm(script: string, apiKey: string, signal: AbortSignal, instructions: string): Promise<Buffer> {
  const sections = splitListeningManuscript(script);
  const controller = new AbortController();
  const synthesisSignal = AbortSignal.any([signal, controller.signal]);
  const clips: Buffer[] = [];
  let size = 0;

  async function readSection(text: string) {
    const options = { instructions, maxPcmBytes };
    try {
      return (await readRealtimeClip(text, apiKey, synthesisSignal, realtimeVoice, options)).pcm;
    } catch (error) {
      synthesisSignal.throwIfAborted();
      if (sections.length === 1 || !(error instanceof InvalidRealtimeAudioError)
        || error.message !== "realtime_invalid_pcm") throw error;
      return (await readRealtimeClip(text, apiKey, synthesisSignal, realtimeVoice, options)).pcm;
    }
  }

  try {
    for (let index = 0; index < sections.length; index += parallelSections) {
      const batch = await Promise.all(sections.slice(index, index + parallelSections).map(readSection));
      for (const clip of batch) {
        if (clips.length) {
          clips.push(sectionPause);
          size += sectionPause.length;
        }
        clips.push(clip);
        size += clip.length;
        if (size > maxPcmBytes) throw new InvalidRealtimeAudioError("listening_pcm_too_large");
      }
    }
  } catch (error) {
    controller.abort();
    throw error;
  }
  signal.throwIfAborted();
  return Buffer.concat(clips, size);
}

export async function synthesizeListeningMp3(
  script: string, level: string, language: ListeningRealtimeLanguage, apiKey: string, signal: AbortSignal,
): Promise<Buffer> {
  const voiceInstructions = listeningInstructions[language];
  const instructions = ["A1", "A2"].includes(level) ? voiceInstructions.script + " " + voiceInstructions.slow : voiceInstructions.script;
  const pcm = await readListeningPcm(script, apiKey, signal, instructions);

  const encoder = new Mp3Encoder(1, sampleRate, bitrateKbps);
  const samples = new Int16Array(samplesPerFrame);
  const parts: Buffer[] = [];
  let outputSize = 0;
  const frameBytes = samplesPerFrame * bytesPerSample;
  for (let offset = 0; offset < pcm.length; offset += frameBytes) {
    if (offset > 0 && offset % (frameBytes * 16) === 0) await setImmediate();
    signal.throwIfAborted();
    const count = Math.min(samples.length, (pcm.length - offset) / bytesPerSample);
    for (let index = 0; index < count; index++) {
      samples[index] = pcm.readInt16LE(offset + index * bytesPerSample);
    }
    const part = encoder.encodeBuffer(samples.subarray(0, count));
    outputSize += part.length;
    if (outputSize > MAX_LISTENING_AUDIO_BYTES) throw new InvalidRealtimeAudioError("listening_mp3_too_large");
    parts.push(Buffer.from(part));
  }
  const tail = encoder.flush();
  signal.throwIfAborted();
  outputSize += tail.length;
  if (!outputSize || outputSize > MAX_LISTENING_AUDIO_BYTES) throw new InvalidRealtimeAudioError("listening_mp3_invalid");
  parts.push(Buffer.from(tail));
  return Buffer.concat(parts, outputSize);
}
