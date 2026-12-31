import "server-only";

import { libraryPernilleRendition } from "./libraryPernilleQueue.server";
import { maxPreparedSpaceAudioBytes } from "./preparedSpaceAudio";

const endpoint = "https://norwayeast.tts.speech.microsoft.com/cognitiveservices/v1";
const speechEscapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" } as const;

export class LibraryPernilleAzureError extends Error {
  constructor(readonly status: number) { super("Azure Speech library request failed"); }
}

export async function synthesizeLibraryPernille(text: string, key: string): Promise<Buffer> {
  if (!key || !text || Array.from(text).length > 8000) throw new Error("Missing or oversized library synthesis input");
  const escaped = text.replace(/[&<>"']/g, character => speechEscapes[character as keyof typeof speechEscapes]);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml; charset=utf-8",
      "X-Microsoft-OutputFormat": libraryPernilleRendition.output,
      "User-Agent": "321school-library-audio",
    },
    body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="nb-NO"><voice name="${libraryPernilleRendition.voice}">${escaped}</voice></speak>`,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(95_000),
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw new LibraryPernilleAzureError(response.status);
  }

  const chunks: Uint8Array[] = [];
  const reader = response.body.getReader();
  let size = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return Buffer.concat(chunks, size);
      size += chunk.value.length;
      if (size > maxPreparedSpaceAudioBytes) throw new Error("Azure Speech audio exceeds the library file limit");
      chunks.push(chunk.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
