import assert from "node:assert/strict";
import { mock } from "node:test";
import { deleteApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { READING_PRACTICE_TEXT_TYPES } from "../a1start/readingPractice";
import { readingPracticeSpokenText } from "../a1start/readingPracticeText";
import { activeLessonSentenceIndex, lessonSentenceStartTime, readLessonSentenceStarts } from "./lessonSentenceTiming";

const markedText = [
  "Jeg ser en ba-nan.",
  "Den er gul.",
  "Jeg ser en to-mat.",
  "Den er rød.",
  "Jeg tar **ba-na-nen**.",
  "Så tar jeg **to-ma-ten**.",
  "Jeg tar en bit.",
].join("\n");

export const expectedSentences = [
  "Jeg ser en banan.",
  "Den er gul.",
  "Jeg ser en tomat.",
  "Den er rød.",
  "Jeg tar bananen.",
  "Så tar jeg tomaten.",
  "Jeg tar en bit.",
];

export const sampleRate = 24_000;
const bytesPerSample = 2;
const wavHeaderBytes = 44;
const wavPrefix = "data:audio/wav;base64,";

export function installReadingPassageFixture() {
  // The application runs its normal route, identity guard and budget calculation.
  // Stub account and budget storage so the route runs without Firebase.
  assert.equal(getApps().length, 0);
  const app = initializeApp({ projectId: "demo-reading-passage-contract" });
  const rows = new Map<string, Record<string, unknown>>();
  let transactions = Promise.resolve();
  const envNames = ["APPROVED_SPEECH_GENERATION", "APPROVED_SPEECH_API_KEY"] as const;
  const previous = envNames.map(name => process.env[name]);
  const profile = (path: string) => path === "users/space-only-fixture"
    ? { role: "student", studentAccessMode: "space_only" }
    : { role: "teacher" };
  const snapshot = (path: string) => ({
    data: () => path.startsWith("users/") ? profile(path) : rows.get(path),
  });

  process.env.APPROVED_SPEECH_GENERATION = "true";
  process.env.APPROVED_SPEECH_API_KEY = "synthetic-contract-key";
  mock.method(globalThis, "fetch", () => { throw Error("Network is disabled for the speech contract test"); });
  mock.method(getAuth(app), "verifyIdToken", async (token: string) => ({
    uid: token, email_verified: true, firebase: { sign_in_provider: "password" },
  }) as DecodedIdToken);
  mock.method(getFirestore(app), "doc", (path: string) => {
    if (path.startsWith("lessons/paa-bordet-") && !rows.has(path)) {
      rows.set(path, {
        ownerId: path.slice("lessons/paa-bordet-".length), title: "På bordet",
        language: "nb", level: "A1_START",
        textType: READING_PRACTICE_TEXT_TYPES.one_to_three_syllables, sourceText: markedText,
      });
    }
    return { path, get: async () => snapshot(path) };
  });
  mock.method(getFirestore(app), "runTransaction", (work: (tx: {
    get: (ref: { path: string }) => Promise<ReturnType<typeof snapshot>>;
    set: (ref: { path: string }, value: Record<string, unknown>) => void;
  }) => Promise<unknown>) => {
    const operation = transactions.then(() => work({
      get: async ({ path }) => snapshot(path),
      set: ({ path }, value) => { rows.set(path, value); },
    }));
    transactions = operation.then(() => undefined, () => undefined);
    return operation;
  });

  return async () => {
    mock.restoreAll();
    for (const [index, name] of envNames.entries()) {
      const value = previous[index];
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await deleteApp(app);
  };
}

export function lessonRequest(uid?: string, signal?: AbortSignal) {
  return new Request("https://fixture.invalid/api/tts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(uid ? { Authorization: "Bearer " + uid } : {}),
    },
    body: JSON.stringify({
      lessonId: "paa-bordet-" + (uid ?? "anonymous"),
      lang: "nb",
      text: readingPracticeSpokenText(markedText),
      readingPassage: true,
    }),
    signal,
  });
}

export async function assertReadingWav(response: Response, clips: readonly Uint8Array[], voice = "marin") {
  assert.equal(response.status, 200, response.ok ? undefined : await response.text());
  assert.match(response.headers.get("Cache-Control") ?? "", /no-store/);
  const audio = await response.json();
  assert.equal(audio.lang, "no");
  assert.equal(audio.voice, voice);
  assert.ok(typeof audio.url === "string" && audio.url.startsWith(wavPrefix));
  const wav = Buffer.from(audio.url.slice(wavPrefix.length), "base64");
  const expectedPcm = Buffer.concat(clips);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.readUInt32LE(4), wav.length - 8);
  assert.equal(wav.toString("ascii", 8, 16), "WAVEfmt ");
  assert.equal(wav.readUInt32LE(16), 16);
  assert.equal(wav.readUInt16LE(20), 1);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), sampleRate);
  assert.equal(wav.readUInt32LE(28), sampleRate * bytesPerSample);
  assert.equal(wav.readUInt16LE(32), bytesPerSample);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.toString("ascii", 36, 40), "data");
  assert.equal(wav.readUInt32LE(40), expectedPcm.length);
  assert.deepEqual(wav.subarray(wavHeaderBytes), expectedPcm);

  let frames = 0;
  const expectedStarts = clips.map(clip => {
    const start = frames / sampleRate;
    frames += clip.length / bytesPerSample;
    return start;
  });
  const duration = frames / sampleRate;
  const starts = readLessonSentenceStarts(audio.sentenceStarts);
  assert.deepEqual(starts, expectedStarts);
  assert.equal(audio.finalSentenceStart, expectedStarts.at(-1));

  const timings = expectedSentences.map((_, index) => ({ startRatio: index / expectedSentences.length }));
  for (const [index, start] of expectedStarts.entries()) {
    assert.equal(lessonSentenceStartTime(timings, index, duration, starts), start);
    assert.equal(activeLessonSentenceIndex(timings, start, duration, starts), index);
    if (index > 0) assert.equal(activeLessonSentenceIndex(timings, start - 1 / sampleRate, duration, starts), index - 1);
  }
  assert.equal(activeLessonSentenceIndex(timings, duration, duration, starts), expectedStarts.length - 1);
  return { audio, wav, duration, sentenceStarts: expectedStarts };
}
