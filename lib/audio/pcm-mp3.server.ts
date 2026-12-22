import "server-only";
import { setImmediate } from "node:timers/promises";
import { InvalidRealtimeAudioError } from "./realtime-reading-speech.server";

const realtimeSampleRate = 24_000;
const samplesPerFrame = 1_152;
const bytesPerSample = 2;

export function pcmLimitForMp3(maxBytes: number, bitrateKbps: number): number {
  return Math.floor(maxBytes * realtimeSampleRate * bytesPerSample / (bitrateKbps * 125));
}

export async function encodePcmMp3(pcm: Buffer, signal: AbortSignal, maxBytes: number, bitrateKbps: number): Promise<Buffer> {
  if (!pcm.length || pcm.length % bytesPerSample) throw new InvalidRealtimeAudioError("realtime_invalid_pcm");
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const encoder = new Mp3Encoder(1, realtimeSampleRate, bitrateKbps);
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
    if (outputSize > maxBytes) throw new InvalidRealtimeAudioError("realtime_mp3_too_large");
    parts.push(Buffer.from(part));
  }
  const tail = encoder.flush();
  signal.throwIfAborted();
  outputSize += tail.length;
  if (!outputSize || outputSize > maxBytes) throw new InvalidRealtimeAudioError("realtime_mp3_invalid");
  parts.push(Buffer.from(tail));
  return Buffer.concat(parts, outputSize);
}
