import assert from "node:assert/strict";
import { after, before, test, type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import OpenAI from "openai";
import { Speech, type SpeechCreateParams } from "openai/resources/audio/speech";
import { POST as readAloud } from "../../app/api/tts/route";
import { synthesizeReadingPassage } from "./speech.server";
import { assertReadingWav, expectedSentences, installReadingPassageFixture, lessonRequest, sampleRate } from "./readingPassage.fixture";

const bytesPerSample = 2;

function tone(index: number) {
  const frames = 2400 + 600 * index;
  const samples = new Uint8Array(frames * bytesPerSample);
  const view = new DataView(samples.buffer);
  const frequency = 180 + index * 60;
  for (let frame = 0; frame < frames; frame++) {
    const sample = Math.round(2048 * Math.sin(2 * Math.PI * frequency * frame / sampleRate));
    view.setInt16(frame * bytesPerSample, sample, true);
  }
  return samples;
}

const clips = new Map(expectedSentences.map((sentence, index) => [sentence, tone(index)]));

function clipFor(sentence: string) {
  const clip = clips.get(sentence);
  assert.ok(clip, "Unexpected input for the synthetic speech provider");
  return clip;
}

let cleanup: () => Promise<void>;
before(() => { cleanup = installReadingPassageFixture(); });
after(() => cleanup());

function stubSpeech(
  t: TestContext,
  makeClip: (input: SpeechCreateParams, signal?: AbortSignal) => Promise<Response> | Response,
) {
  return t.mock.method(Speech.prototype, "create", async (
    body: SpeechCreateParams,
    options: { signal?: AbortSignal },
  ) => makeClip(body, options.signal));
}

async function assertCompletePassage(response: Response) {
  const { audio } = await assertReadingWav(response, [...clips.values()]);
  return audio;
}

async function assertAudioError(response: Response, status: number, message: string) {
  assert.equal(response.status, status);
  assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
  assert.deepEqual(await response.json(), { error: message });
}

test("complete Bokmål text, playable WAV bytes, and sample-accurate sentence markers survive replay", async t => {
  const speech = stubSpeech(t, async body => {
    assert.equal(body.response_format, "pcm");
    assert.equal(body.voice, "marin");
    assert.match(body.instructions ?? "", /verbatim in no/);
    if (body.input === expectedSentences[0]) await delay(10);
    return new Response(clipFor(body.input));
  });

  const audio = await assertCompletePassage(await readAloud(lessonRequest("wav-fixture")));
  assert.deepEqual(
    speech.mock.calls.map(call => call.arguments[0].input).sort(),
    [...expectedSentences].sort(),
  );
  const replay = await assertCompletePassage(await readAloud(lessonRequest("wav-fixture")));
  assert.deepEqual(replay, audio);
  assert.equal(speech.mock.callCount(), expectedSentences.length);
});

test("a malformed penultimate clip returns an error and is replaced on retry", async t => {
  const penultimate = expectedSentences.at(-2);
  let malformed = true;
  const speech = stubSpeech(t, body => new Response(
    body.input === penultimate && malformed ? new Uint8Array([1, 2, 3]) : clipFor(body.input),
  ));

  await assertAudioError(await readAloud(lessonRequest("retry-fixture")), 502, "Kunne ikke lage lyd.");
  malformed = false;
  await assertCompletePassage(await readAloud(lessonRequest("retry-fixture")));
  const inputs = speech.mock.calls.map(call => call.arguments[0].input);
  assert.equal(inputs.filter(input => input === penultimate).length, 2);
  assert.equal(inputs.filter(input => input === expectedSentences[0]).length, 1);
});

test("empty PCM returns a controlled error without a partial passage", async t => {
  stubSpeech(t, () => new Response(new Uint8Array()));
  await assertAudioError(await readAloud(lessonRequest("empty-fixture")), 502, "Kunne ikke lage lyd.");
});

test("a provider timeout returns 504 without exposing provider details", async t => {
  stubSpeech(t, () => { throw new OpenAI.APIConnectionTimeoutError({ message: "Synthetic provider timeout" }); });
  await assertAudioError(await readAloud(lessonRequest("timeout-fixture")), 504, "Kunne ikke spille av lyd. Prøv igjen.");
});

test("aborting a request cancels synthesis without returning a partial WAV", async t => {
  const request = new AbortController();
  stubSpeech(t, (_body, signal) => {
    assert.ok(signal);
    request.abort();
    signal.throwIfAborted();
    return new Response();
  });
  await assertAudioError(await readAloud(lessonRequest("abort-fixture", request.signal)), 503, "Kunne ikke spille av lyd. Prøv igjen.");
});

test("unauthenticated and Space-only requests are rejected before speech generation", async t => {
  const speech = stubSpeech(t, () => { throw Error("Unexpected speech generation"); });
  await assertAudioError(await readAloud(lessonRequest()), 401, "Logg inn for å bruke lyd.");
  await assertAudioError(await readAloud(lessonRequest("space-only-fixture")), 403, "Åpne oppgaven fra ditt Space for å bruke lyd.");
  assert.equal(speech.mock.callCount(), 0);
});

test("the reading rollout selects Marin for Bokmål passages and preserves the four-argument caller", async t => {
  const env = {
    NODE_ENV: "development",
    NEXT_PUBLIC_USE_EMULATORS: "true",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-reading-passage-contract",
    FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
    LOCAL_READING_REALTIME_VOICE: "cedar",
    READING_REALTIME_BOKMAL: "false",
    LISTENING_REALTIME_BOKMAL: "false",
  };
  const previousEnv = Object.keys(env).map(key => [key, process.env[key]] as const);
  const originalWebSocket = globalThis.WebSocket;
  t.after(() => {
    for (const [key, value] of previousEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    globalThis.WebSocket = originalWebSocket;
  });
  Object.assign(process.env, env);
  const requests: Array<{ voice: string; text: string }> = [];
  class RealtimeFixture extends EventTarget {
    private voice = "";
    constructor(url: URL) {
      super();
      assert.equal(url.searchParams.get("model"), "gpt-realtime-2.1-mini");
      this.emit({ type: "session.created", session: { model: "gpt-realtime-2.1-mini" } });
    }
    private emit(message: object) {
      queueMicrotask(() => this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(message) })));
    }
    send(payload: string) {
      const event = JSON.parse(payload);
      if (event.type === "session.update") {
        this.voice = event.session.audio.output.voice;
        assert.equal(event.session.tracing, null);
        this.emit({ type: "session.updated", session: event.session });
        return;
      }
      assert.equal(event.type, "response.create");
      const text = event.response.input[0].content[0].text;
      requests.push({ voice: this.voice, text });
      this.emit({ type: "response.output_audio.delta", delta: Buffer.from(clipFor(text)).toString("base64") });
      this.emit({ type: "response.done", response: { status: "completed" } });
    }
    close() {}
  }
  globalThis.WebSocket = RealtimeFixture as unknown as typeof WebSocket;
  const speech = stubSpeech(t, body => new Response(clipFor(body.input)));
  const uid = "ordinary-local-reading-fixture";
  await assertAudioError(await readAloud(lessonRequest()), 401, "Logg inn for å bruke lyd.");
  await assertReadingWav(await readAloud(lessonRequest(uid)), [...clips.values()], "cedar");
  await assertReadingWav(await readAloud(lessonRequest(uid)), [...clips.values()], "cedar");
  assert.deepEqual(requests.map(request => request.text).sort(), [...expectedSentences].sort());
  assert.ok(requests.every(request => request.voice === "cedar"));
  assert.equal(speech.mock.callCount(), 0);

  process.env.LOCAL_READING_REALTIME_VOICE = "marin";
  await assertReadingWav(await readAloud(lessonRequest(uid)), [...clips.values()], "marin");
  assert.equal(requests.filter(request => request.voice === "marin").length, expectedSentences.length);
  const family = await synthesizeReadingPassage(
    { uid, role: "teacher", anonymous: false }, expectedSentences.join("\n"), "no", new AbortController().signal,
  );
  assert.equal(family.voice, undefined);
  assert.equal(speech.mock.callCount(), expectedSentences.length);

  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "another-project";
  await assertReadingWav(await readAloud(lessonRequest("outside-demo-fixture")), [...clips.values()]);
  assert.equal(speech.mock.callCount(), 2 * expectedSentences.length);
  assert.equal(requests.length, 2 * expectedSentences.length);

  Object.assign(process.env, { NODE_ENV: "production", LISTENING_REALTIME_BOKMAL: "true" });
  await assertReadingWav(await readAloud(lessonRequest("listening-enabled-fixture")), [...clips.values()]);
  assert.equal(requests.length, 2 * expectedSentences.length);
  process.env.READING_REALTIME_BOKMAL = "true";
  await assertReadingWav(await readAloud(lessonRequest("reading-enabled-fixture")), [...clips.values()], "marin");
  assert.equal(requests.length, 3 * expectedSentences.length);
  assert.ok(requests.slice(-expectedSentences.length).every(request => request.voice === "marin"));
  const otherLanguage = await synthesizeReadingPassage(
    { uid: "nynorsk-fixture", role: "teacher", anonymous: false }, expectedSentences.join("\n"), "nn", new AbortController().signal, "nn",
  );
  assert.equal(otherLanguage.voice, undefined);
  assert.equal(speech.mock.callCount(), 4 * expectedSentences.length);
});
