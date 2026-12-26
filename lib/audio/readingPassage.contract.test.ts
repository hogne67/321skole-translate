import assert from "node:assert/strict";
import { after, before, test, type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { Speech, type SpeechCreateParams } from "openai/resources/audio/speech";
import { installRealtimeSpeechFixture, type FixtureSpeechRequest } from "./realtime-speech.fixture";
import { POST as readAloud } from "../../app/api/tts/route";
import { assertReadingWav, expectedSentences, installReadingPassageFixture, lessonRequest, sampleRate } from "./readingPassage.fixture";
import { synthesizeReadingPassage } from "./speech.server";
import { approvedReadingPassage, matchesApprovedReadingInput } from "./approvedSpeech.server";
import { isTableReadingCandidate, READING_PRACTICE_TEXT_TYPES, TABLE_READING_EXAMPLE } from "../a1start/readingPractice";

test("Lessons and Spaces recognise exactly the approved reading with LF and CRLF", () => {
  const stage = "one_to_three_syllables";
  const lesson = {
    language: "nb", title: TABLE_READING_EXAMPLE.title, level: "A1_START",
    textType: READING_PRACTICE_TEXT_TYPES[stage], sourceText: TABLE_READING_EXAMPLE.text,
  };
  const approved = approvedReadingPassage(lesson);
  assert.ok(approved);
  for (const lineBreak of ["\n", "\r\n"]) {
    const text = "  " + lesson.sourceText.replaceAll("\n", lineBreak).normalize("NFD") + "  ";
    assert.ok(isTableReadingCandidate(lesson, stage, text));
    assert.ok(approvedReadingPassage({ ...lesson, sourceText: text }));
    assert.ok(matchesApprovedReadingInput(text, approved));
    const changed = text.replace("banan", "appelsin");
    assert.equal(isTableReadingCandidate(lesson, stage, changed), false);
    assert.equal(matchesApprovedReadingInput(changed, approved), false);
  }
  assert.equal(isTableReadingCandidate({ ...lesson, title: "Min tekst" }, stage, lesson.sourceText), false);
  assert.equal(isTableReadingCandidate({ ...lesson, level: "A2" }, stage, lesson.sourceText), false);
  assert.equal(isTableReadingCandidate(lesson, null, lesson.sourceText), false);
});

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

function stubSpeech(t: TestContext, clipForRequest: (request: FixtureSpeechRequest) => Uint8Array | Promise<Uint8Array> = ({ text }) => clipFor(text)) {
  const fixture = installRealtimeSpeechFixture(clipForRequest);
  t.after(fixture.restore);
  return fixture;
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
    assert.equal(body.voice, "marin");
    assert.match(body.instructions ?? "", /bokmål/);
    if (body.text === expectedSentences[0]) await delay(10);
    return clipFor(body.text);
  });

  const audio = await assertCompletePassage(await readAloud(lessonRequest("wav-fixture")));
  assert.deepEqual(
    speech.calls.map(call => call.text).sort(),
    [...expectedSentences].sort(),
  );
  const replay = await assertCompletePassage(await readAloud(lessonRequest("wav-fixture")));
  assert.deepEqual(replay, audio);
  assert.equal(speech.calls.length, expectedSentences.length);
});

test("a malformed penultimate clip returns an error and is replaced on retry", async t => {
  const penultimate = expectedSentences.at(-2);
  let malformed = true;
  const speech = stubSpeech(t, body => body.text === penultimate && malformed ? new Uint8Array([1, 2, 3]) : clipFor(body.text));

  await assertAudioError(await readAloud(lessonRequest("retry-fixture")), 502, "Kunne ikke lage lyd.");
  malformed = false;
  await assertCompletePassage(await readAloud(lessonRequest("retry-fixture")));
  const inputs = speech.calls.map(call => call.text);
  assert.equal(inputs.filter(input => input === penultimate).length, 2);
  assert.equal(inputs.filter(input => input === expectedSentences[0]).length, 1);
});

test("empty PCM returns a controlled error without a partial passage", async t => {
  stubSpeech(t, () => new Uint8Array());
  await assertAudioError(await readAloud(lessonRequest("empty-fixture")), 502, "Kunne ikke lage lyd.");
});

test("a provider timeout returns 504 without exposing provider details", async t => {
  const timeout = new AbortController();
  const originalTimeout = AbortSignal.timeout;
  t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 35_000 ? timeout.signal : originalTimeout(ms));
  stubSpeech(t, ({ text }) => {
    timeout.abort(new DOMException("Synthetic provider timeout", "TimeoutError"));
    return clipFor(text);
  });
  await assertAudioError(await readAloud(lessonRequest("timeout-fixture")), 504, "Kunne ikke spille av lyd. Prøv igjen.");
});

test("aborting a request cancels synthesis without returning a partial WAV", async t => {
  const request = new AbortController();
  const provider = stubSpeech(t, ({ text }) => {
    request.abort();
    return clipFor(text);
  });
  await assertAudioError(await readAloud(lessonRequest("abort-fixture", request.signal)), 503, "Kunne ikke spille av lyd. Prøv igjen.");
  assert.equal(provider.closed(), provider.calls.length);
});

test("unauthenticated and Space-only requests are rejected before speech generation", async t => {
  const speech = stubSpeech(t, () => { throw Error("Unexpected speech generation"); });
  await assertAudioError(await readAloud(lessonRequest()), 401, "Logg inn for å bruke lyd.");
  await assertAudioError(await readAloud(lessonRequest("space-only-fixture")), 403, "Åpne oppgaven fra ditt Space for å bruke lyd.");
  assert.equal(speech.calls.length, 0);
});

test("a disabled switch or missing dedicated key cannot use the old speech settings", async t => {
  const provider = stubSpeech(t);
  const saved = { ...process.env };
  const keys = ["APPROVED_SPEECH_GENERATION", "APPROVED_SPEECH_API_KEY", "OPENAI_API_KEY", "READING_REALTIME_BOKMAL"];
  t.after(() => {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });
  process.env.OPENAI_API_KEY = "old-config-fixture";
  process.env.READING_REALTIME_BOKMAL = "true";
  process.env.APPROVED_SPEECH_GENERATION = "false";
  await assertAudioError(await readAloud(lessonRequest("switch-off")), 403, "Ny lydgenerering er slått av.");
  process.env.APPROVED_SPEECH_GENERATION = "true";
  delete process.env.APPROVED_SPEECH_API_KEY;
  await assertAudioError(await readAloud(lessonRequest("key-missing")), 503, "Lyd er midlertidig utilgjengelig.");
  assert.equal(provider.opened(), 0);
});

test("only the approved passage and language can reach the speech transport", async t => {
  const provider = stubSpeech(t);
  const req = lessonRequest("unapproved-fixture");
  const body = await req.json();
  for (const override of [
    { text: "En annen tekst." }, { lessonId: "unknown" }, { lang: "nn" },
    { lang: "se" }, { lang: "pt-PT" }, { purpose: "teacher_feedback" },
    { readingPassage: false },
  ]) {
    const result = await readAloud(new Request(req.url, {
      method: "POST", headers: req.headers, body: JSON.stringify({ ...body, ...override }),
    }));
    assert.equal(result.status, "lessonId" in override ? 404 : 403);
  }
  assert.equal(provider.opened(), 0);
});

test("existing passage callers keep their voice switches and the four-argument caller keeps Speech API", async t => {
  const env = {
    NODE_ENV: "development",
    OPENAI_API_KEY: "synthetic-existing-speech-key",
    NEXT_PUBLIC_USE_EMULATORS: "true",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-reading-passage-contract",
    FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
    LOCAL_READING_REALTIME_VOICE: "cedar",
    READING_REALTIME_BOKMAL: "false",
    LISTENING_REALTIME_BOKMAL: "false",
  };
  const previous = Object.entries(env).map(([key]) => [key, process.env[key]] as const);
  t.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  Object.assign(process.env, env);
  const realtime = stubSpeech(t);
  const legacy = t.mock.method(Speech.prototype, "create", async (body: SpeechCreateParams) => {
    assert.equal(body.model, "gpt-4o-mini-tts");
    assert.equal(body.response_format, "pcm");
    return new Response(Buffer.from(clipFor(body.input)));
  });
  const account = (uid: string) => ({ uid, role: "teacher", anonymous: false });
  const passage = expectedSentences.join("\n");
  const signal = new AbortController().signal;
  const read = (uid: string, language = "nb") =>
    synthesizeReadingPassage(account(uid), passage, "no", signal, language);

  assert.equal((await read("legacy-local-cedar")).voice, "cedar");
  process.env.LOCAL_READING_REALTIME_VOICE = "marin";
  assert.equal((await read("legacy-local-marin")).voice, "marin");
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "another-project";
  assert.equal((await read("legacy-outside-demo")).voice, undefined);
  Object.assign(process.env, { NODE_ENV: "production", LISTENING_REALTIME_BOKMAL: "true" });
  assert.equal((await read("legacy-listening-only")).voice, undefined);
  process.env.READING_REALTIME_BOKMAL = "true";
  assert.equal((await read("legacy-reading-enabled")).voice, "marin");
  assert.equal((await read("legacy-nynorsk", "nn")).voice, undefined);
  const family = await synthesizeReadingPassage(account("legacy-family"), passage, "no", signal);
  assert.equal(family.voice, undefined);
  assert.equal(family.sentenceStarts?.length, expectedSentences.length);
  assert.equal(legacy.mock.callCount(), 4 * expectedSentences.length);
  assert.equal(realtime.calls.length, 3 * expectedSentences.length);
});
