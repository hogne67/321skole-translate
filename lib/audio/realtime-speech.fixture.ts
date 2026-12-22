import assert from "node:assert/strict";
import { realtimeModel } from "./realtime-reading-speech.server";
import { sampleRate as realtimeSampleRate } from "./readingPassage.fixture";

export type FixtureSpeechRequest = { text: string; voice: string; instructions: string };
const tone = Buffer.alloc(realtimeSampleRate / 2);
for (let offset = 0; offset < tone.length; offset += 2) {
  tone.writeInt16LE(Math.round(5_000 * Math.sin(offset / 20)), offset);
}

export function installRealtimeSpeechFixture(
  clipFor: (request: FixtureSpeechRequest) => Uint8Array | undefined | Promise<Uint8Array | undefined> = () => tone,
) {
  const original = globalThis.WebSocket;
  const calls: FixtureSpeechRequest[] = [];
  let opened = 0;
  let closed = 0;

  class FixtureSocket extends EventTarget {
    private configuration = { voice: "", instructions: "" };
    private ended = false;

    constructor(url: URL) {
      super();
      opened++;
      assert.equal(url.searchParams.get("model"), realtimeModel);
      this.emit({ type: "session.created", session: { model: realtimeModel } });
    }

    private emit(message: object) {
      queueMicrotask(() => {
        if (!this.ended) this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(message) }));
      });
    }

    send(payload: string) {
      const event = JSON.parse(payload);
      if (event.type === "session.update") {
        const { session } = event;
        assert.equal(session.tracing, null);
        assert.deepEqual(session.audio.output.format, { type: "audio/pcm", rate: realtimeSampleRate });
        this.configuration = { voice: session.audio.output.voice, instructions: session.instructions };
        this.emit({ type: "session.updated", session });
        return;
      }
      assert.equal(event.type, "response.create");
      const request = { ...this.configuration, text: event.response.input[0].content[0].text };
      calls.push(request);
      void Promise.resolve(clipFor(request)).then(bytes => {
        if (bytes?.length) this.emit({ type: "response.output_audio.delta", delta: Buffer.from(bytes).toString("base64") });
        this.emit({ type: "response.done", response: { status: "completed" } });
      }, () => this.emit({ type: "error", error: { code: "synthetic_failure" } }));
    }

    close() {
      if (!this.ended) closed++;
      this.ended = true;
    }
  }

  globalThis.WebSocket = FixtureSocket as unknown as typeof WebSocket;
  return { calls, restore: () => { globalThis.WebSocket = original; }, opened: () => opened, closed: () => closed };
}
