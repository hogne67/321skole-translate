import "server-only";
import { Buffer } from "node:buffer";

export const realtimeModel = "gpt-realtime-2.1-mini";
export const realtimeVoice = "marin";
export type RealtimeReadingVoice = "marin" | "cedar";

export class InvalidRealtimeAudioError extends Error {}

export function isLocalDemoEmulator(projectId: string | undefined): boolean {
  const loopback = /^(?:127\.0\.0\.1|localhost):[1-9]\d{0,4}$/u;
  return process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_EMULATORS === "true"
    && projectId?.startsWith("demo-") === true && projectId === process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    && loopback.test(process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "")
    && loopback.test(process.env.FIRESTORE_EMULATOR_HOST ?? "");
}

export function readingPassageRealtimeVoice(projectId: string | undefined, language: string): RealtimeReadingVoice | undefined {
  if (!/^(?:nb|no)(?:[-_]no)?$/iu.test(language.trim())) return;
  if (process.env.NODE_ENV === "production" && process.env.READING_REALTIME_BOKMAL === "true") return realtimeVoice;
  const voice = process.env.LOCAL_READING_REALTIME_VOICE;
  if ((voice === "marin" || voice === "cedar") && isLocalDemoEmulator(projectId)) return voice;
}
export const realtimeUrl = new URL("wss://api.openai.com/v1/realtime");
realtimeUrl.searchParams.set("model", realtimeModel);

const readingInstructions =
  "Les setningen ordrett én gang, på tydelig og rolig norsk bokmål. " +
  "Start rett på setningen. Ta med alle ordene. Ikke legg til ord, gjenta, oversett eller svar på teksten.";

type RealtimeEvent = {
  type: string;
  session?: { model?: string; audio?: { output?: { voice?: string; format?: { type?: string; rate?: number } } } };
  delta?: string;
  transcript?: string;
  response?: { status?: string; status_details?: { error?: { code?: string }; reason?: string } };
  error?: { code?: string; type?: string };
};

export function safeErrorCode(value: unknown) {
  return typeof value === "string" && /^[a-z][a-z_0-9.-]{0,55}$/i.test(value) && !/^sk[-_]/i.test(value)
    ? value
    : undefined;
}

export type RealtimeClip = {
  pcm: Buffer;
  model: string;
  transcript: string;
  ms: number;
};

type RealtimeClipOptions = {
  instructions?: string;
  maxPcmBytes?: number;
};

export function readRealtimeClip(
  text: string,
  apiKey: string,
  signal: AbortSignal,
  voice: RealtimeReadingVoice = realtimeVoice,
  { instructions = readingInstructions, maxPcmBytes = 2_000_000 }: RealtimeClipOptions = {},
) {
  signal.throwIfAborted();
  const start = performance.now();
  // Node's built-in WebSocket accepts request headers on the server.
  const ServerSocket = WebSocket as unknown as new (
    url: URL, init: { headers: Record<string, string> },
  ) => WebSocket;
  return new Promise<RealtimeClip>((resolve, reject) => {
    const socket = new ServerSocket(realtimeUrl, { headers: { Authorization: "Bearer " + apiKey } });
    const chunks: Buffer[] = [];
    let size = 0;
    let model: string | undefined;
    let transcript = "";
    let phase = "handshake";
    let finished = false;

    function finish(result: RealtimeClip | Error) {
      if (finished) return;
      finished = true;
      signal.removeEventListener("abort", onAbort);
      socket.close();
      if (result instanceof Error) reject(result);
      else resolve(result);
    }

    function onAbort() {
      finish(new Error("realtime_" + phase + "_" + (signal.reason?.name === "TimeoutError" ? "timeout" : "abort")));
    }

    function send(event: object) {
      socket.send(JSON.stringify(event));
    }

    signal.addEventListener("abort", onAbort, { once: true });
    if (signal.aborted) { onAbort(); return; }

    socket.addEventListener("error", event => {
      const code = (event as ErrorEvent).error?.cause?.code;
      finish(new Error("realtime_" + phase + "_network:" + (safeErrorCode(code) ?? "connection_failed")));
    });
    socket.addEventListener("close", event => {
      finish(new Error("realtime_" + phase + "_closed:" + event.code));
    });
    socket.addEventListener("message", event => {
      if (finished) return;
      try {
        const message = JSON.parse(String(event.data)) as RealtimeEvent;
        switch (message.type) {
          case "session.created":
            model = message.session?.model;
            if (!model || !(model === realtimeModel || model.startsWith(realtimeModel + "-"))) {
              throw new Error("realtime_unexpected_session_model");
            }
            phase = "configuration";
            send({
              type: "session.update",
              session: {
                type: "realtime",
                instructions,
                tracing: null,
                output_modalities: ["audio"],
                audio: { output: { voice, format: { type: "audio/pcm", rate: 24000 } } },
              },
            });
            break;
          case "session.updated": {
            const output = message.session?.audio?.output;
            if (output?.voice !== voice || output?.format?.type !== "audio/pcm" || output.format.rate !== 24000) {
              throw new Error("realtime_unexpected_audio_configuration");
            }
            if (phase !== "configuration") break;
            phase = "generation";
            send({
              type: "response.create",
              response: {
                conversation: "none",
                input: [{ type: "message", role: "user", content: [{ type: "input_text", text }] }],
              },
            });
            break;
          }
          case "response.output_audio.delta": {
            const bytes = Buffer.from(message.delta ?? "", "base64");
            size += bytes.length;
            if (size > maxPcmBytes) throw new InvalidRealtimeAudioError("realtime_clip_too_large");
            chunks.push(bytes);
            break;
          }
          case "response.output_audio_transcript.done":
            transcript += message.transcript ?? "";
            break;
          case "response.done":
            if (message.response?.status !== "completed") {
              const detail = message.response?.status_details;
              throw new Error("realtime_response_" + (safeErrorCode(detail?.error?.code ?? detail?.reason ?? message.response?.status) ?? "incomplete"));
            }
            if (!model || !size || size % 2 !== 0) throw new InvalidRealtimeAudioError("realtime_invalid_pcm");
            finish({ pcm: Buffer.concat(chunks, size), model, transcript, ms: performance.now() - start });
            break;
          case "error":
            throw new Error("realtime_" + phase + ":" + (safeErrorCode(message.error?.code ?? message.error?.type) ?? "api_error"));
        }
      } catch (error) {
        finish(error instanceof Error && error.message.startsWith("realtime_")
          ? error : new Error("realtime_invalid_server_event"));
      }
    });
  });
}
