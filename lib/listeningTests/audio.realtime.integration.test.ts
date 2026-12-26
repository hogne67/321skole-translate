import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, mock, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { Speech } from "openai/resources/audio/speech";
import { POST } from "../../app/api/listening-tests/audio/route";
import { listeningRealtimeLanguage } from "../audio/listening-realtime.server";
import { realtimeModel } from "../audio/realtime-reading-speech.server";
import { LANGUAGES } from "../languages";
import { getBucketLimit, getQuotaBucket } from "../featureAccess";
import { getUsageAdmin, incrementUsageAdmin } from "../usageAdmin";
import { exampleListeningTest, exampleStartListeningTest } from "./fixtures";

const projectId = "demo-listening-marin-local";
const authHost = "127.0.0.1:9347";
assert.equal(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, projectId);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8347");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, authHost);
assert.equal(process.env.NEXT_PUBLIC_USE_EMULATORS, "true");
assert.equal(process.env.NODE_ENV, "development");
process.env.LOCAL_LISTENING_REALTIME = "true";
process.env.OPENAI_API_KEY = "emulator-only-no-provider-requests";

const app = initializeApp({ projectId });
const db = getFirestore(app);
const auth = getAuth(app);
const profiles: string[] = [];
const originalFetch = globalThis.fetch;
const originalWebSocket = globalThis.WebSocket;
const pcm = Buffer.alloc(24_000 * 2);
for (let i = 0; i < 24_000; i++) pcm.writeInt16LE(Math.round(5_000 * Math.sin(i / 10)), 2 * i);
const realtimeCalls: string[] = [];
const realtimeInstructions: string[] = [];
let speechCalls = 0;
let openedSockets = 0;
let providerResponse: "sound" | "empty" | "pending" | "failure" = "sound";
const emptyResponses = new Map<string, number>();
let responseRequested: (() => void) | undefined;
let teacher: Awaited<ReturnType<typeof signIn>>;
let pupil: typeof teacher;
let unverified: typeof teacher;

class TestRealtimeSocket extends EventTarget {
  constructor(url: URL) {
    super();
    openedSockets++;
    assert.equal(realtimeModel, "gpt-realtime-2.1-mini");
    assert.equal(url.searchParams.get("model"), realtimeModel);
    this.receive({ type: "session.created", session: { model: realtimeModel } });
  }

  private receive(event: object) {
    queueMicrotask(() => this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(event) })));
  }

  send(encoded: string) {
    const event = JSON.parse(encoded);
    if (event.type === "session.update") {
      assert.equal(event.session.tracing, null);
      assert.equal(event.session.audio.output.voice, "marin");
      assert.equal(event.session.audio.output.format.rate, 24_000);
      realtimeInstructions.push(event.session.instructions);
      this.receive({ type: "session.updated", session: event.session });
      return;
    }
    assert.equal(event.type, "response.create");
    const text: string = event.response.input[0].content[0].text;
    realtimeCalls.push(text);
    responseRequested?.();
    if (providerResponse === "pending") return;
    if (providerResponse === "failure") {
      this.receive({ type: "error", error: { code: "synthetic_failure" } });
      return;
    }
    const empty = emptyResponses.get(text) ?? 0;
    if (empty) emptyResponses.set(text, empty - 1);
    if (providerResponse === "sound" && !empty) {
      this.receive({ type: "response.output_audio.delta", delta: pcm.toString("base64") });
    }
    this.receive({ type: "response.done", response: { status: "completed" } });
  }

  close() {}
}

async function signIn(role: "teacher" | "student", emailVerified = true) {
  const uid = randomUUID();
  const email = uid + "@example.invalid";
  const password = randomUUID();
  await auth.createUser({ uid, email, password, emailVerified });
  profiles.push(uid);
  await db.doc(`users/${uid}`).set({
    role, plan: "plus", ...(role === "student" ? { studentAccessMode: "space_only" } : {}),
  });
  const response = await originalFetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`,
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) },
  );
  assert.equal(response.status, 200);
  const { idToken } = await response.json() as { idToken: string };
  assert(idToken);
  return { uid, idToken };
}

before(async () => {
  globalThis.WebSocket = TestRealtimeSocket as unknown as typeof WebSocket;
  mock.method(Speech.prototype, "create", async () => {
    speechCalls++;
    throw new Error("Unexpected legacy Speech API call");
  });
  [teacher, pupil, unverified] = await Promise.all([signIn("teacher"), signIn("student"), signIn("teacher", false)]);
});

after(async () => {
  globalThis.WebSocket = originalWebSocket;
  mock.restoreAll();
  for (const uid of profiles) {
    await db.recursiveDelete(db.doc(`users/${uid}`));
    await auth.deleteUser(uid);
  }
  await deleteApp(app);
  assert.equal(speechCalls, 0, "no request may fall back to the retired Speech API");
});

function request(token?: string, script = "Vi møtes i morgen.", level = "A1", language = "nb", signal?: AbortSignal) {
  return new Request("http://local.invalid/api/listening-tests/audio", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ script, level, language }),
    signal,
  });
}

async function usage() {
  return (await getUsageAdmin(teacher.uid))[getQuotaBucket("producer_create_reading_test")] ?? 0;
}

async function assertUpload(response: Response, status: number) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), {
    code: "AUDIO_UPLOAD_REQUIRED", error: "Upload an audio file for this listening test.",
  });
}

async function assertMp3(response: Response) {
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert(bytes.length > 1000 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
}

test("denied roles and invalid scripts reach neither speech provider nor quota", async () => {
  assert.equal((await POST(request())).status, 401);
  assert.equal((await POST(request(unverified.idToken))).status, 403);
  assert.equal((await POST(request(pupil.idToken))).status, 403);
  assert.equal((await POST(request(teacher.idToken, ""))).status, 400);
  assert.equal((await POST(request(teacher.idToken, "a".repeat(4001)))).status, 400);
  const denied = await POST(request(pupil.idToken, "Hola.", "A1", "es"));
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, "QUOTA");
  assert.equal((await POST(request(teacher.idToken, "Hello.", "A1", "unknown"))).status, 400);
  assert.equal(openedSockets + speechCalls, 0);
  assert.equal(await usage(), 0);
});

test("an exhausted teacher quota stays a denial even for upload languages", async () => {
  const account = await signIn("teacher");
  const bucket = getQuotaBucket("producer_create_reading_test");
  const limit = getBucketLimit("teacher", "plus", bucket);
  await incrementUsageAdmin(account.uid, bucket, limit);
  const before = openedSockets;
  for (const language of ["nb", "es"]) {
    const denied = await POST(request(account.idToken, "123.", "A1", language));
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).code, "QUOTA");
  }
  assert.equal(openedSockets, before);
  assert.equal((await getUsageAdmin(account.uid))[bucket], limit);
});

test("A1 questions and complete A2 manuscript reach Realtime unchanged and return MP3", async () => {
  const beforeUsage = await usage();
  const shortScripts = exampleStartListeningTest.clips!.map((clip, i) => exampleStartListeningTest.tasks[i].prompt + "\n\n" + clip.script);
  const scripts = [...shortScripts, exampleListeningTest.script];
  for (const [index, script] of scripts.entries()) {
    const response = await POST(request(teacher.idToken, script, index < shortScripts.length ? "A1" : "A2"));
    await assertMp3(response);
  }
  assert.deepEqual(realtimeCalls, scripts);
  assert(realtimeInstructions.every(instruction => instruction.includes("Les hele manuset ordrett")));
  assert.equal(speechCalls, 0);
  assert.equal(await usage(), beforeUsage + scripts.length);
});

test("unavailable Realtime, empty PCM and cancellation do not charge quota", async () => {
  const beforeUsage = await usage();
  try {
    providerResponse = "failure";
    await assertUpload(await POST(request(teacher.idToken)), 500);
    providerResponse = "empty";
    await assertUpload(await POST(request(teacher.idToken)), 502);
    providerResponse = "pending";
    const controller = new AbortController();
    const requested = new Promise<void>(resolve => { responseRequested = resolve; });
    const response = POST(request(teacher.idToken, undefined, "A1", "nb", controller.signal));
    await Promise.race([requested, response.then(() => assert.fail("Expected provider request before cancellation"))]);
    controller.abort();
    assert.equal((await response).status, 499);
    assert.equal(await usage(), beforeUsage);
  } finally {
    providerResponse = "sound";
    responseRequested = undefined;
  }
});

test("a Realtime timeout offers upload without charging quota", async (t) => {
  const beforeUsage = await usage();
  const deadline = new AbortController();
  const timeout = AbortSignal.timeout.bind(AbortSignal);
  t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 45_000 ? deadline.signal : timeout(ms));
  try {
    providerResponse = "pending";
    responseRequested = () => deadline.abort(new DOMException("Test deadline", "TimeoutError"));
    await assertUpload(await POST(request(teacher.idToken)), 504);
    assert.equal(await usage(), beforeUsage);
  } finally {
    providerResponse = "sound";
    responseRequested = undefined;
  }
});

test("the route sends long Bokmål and both selected languages to Realtime with the appropriate instructions", async () => {
  const beforeUsage = await usage();
  const beforeSpeech = speechCalls;
  const examples = [
    { language: "nb", script: "Lang tekst. ".repeat(400).slice(0, 3998).trimEnd() + ".", instruction: "naturlig norsk bokmål" },
    { language: "en", script: "The reading group will meet after lunch.", instruction: "natural English" },
    { language: "pt-BR", script: "O grupo de leitura vai se reunir depois do almoço.", instruction: "português natural do Brasil" },
  ];
  for (const { language, script, instruction } of examples) {
    const beforeRealtime = realtimeCalls.length;
    const response = await POST(request(teacher.idToken, script, "B1", language));
    await assertMp3(response);
    const parts = realtimeCalls.slice(beforeRealtime);
    assert.equal(parts.join(" ").replace(/\s+/gu, " "), script);
    assert.equal(parts.length > 1, language === "nb");
    assert(realtimeInstructions.at(-1)?.includes(instruction));
  }
  assert.equal(speechCalls, beforeSpeech);
  assert.equal(await usage(), beforeUsage + examples.length);
});

test("a long manuscript keeps its paragraph order and retries only the empty section", async () => {
  const paragraphs = ["Første", "Andre", "Tredje", "Fjerde", "Siste"].map(heading =>
    heading + " del. " + "Hver deltaker hørte beskjeden og noterte det viktigste. ".repeat(9).trimEnd());
  const script = paragraphs.join("\r\n\r\n");
  const beforeUsage = await usage();
  const start = realtimeCalls.length;

  emptyResponses.set(paragraphs[1], 1);
  const response = await POST(request(teacher.idToken, script, "B2"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert((await response.arrayBuffer()).byteLength > 5 * 16_000);
  assert.deepEqual(realtimeCalls.slice(start), [paragraphs[0], paragraphs[1], paragraphs[1], ...paragraphs.slice(2)]);
  assert.equal(await usage(), beforeUsage + 1);

  emptyResponses.set(paragraphs[1], 2);
  const failed = await POST(request(teacher.idToken, script, "B2"));
  assert.equal(failed.status, 502);
  assert.equal(await usage(), beforeUsage + 1);
  emptyResponses.clear();
});

test("every other listed language requires upload before transport or charging", async () => {
  const beforeUsage = await usage();
  const before = openedSockets;
  const other = LANGUAGES.filter(item => !["nb", "en", "pt-BR"].includes(item.code));
  assert(other.some(item => item.code === "pt-PT"));
  for (const { code } of other) {
    await assertUpload(await POST(request(teacher.idToken, "123.", "A1", code)), 422);
  }
  assert.equal(openedSockets, before);
  assert.equal(speechCalls, 0);
  assert.equal(await usage(), beforeUsage);
});

test("disabled Realtime, missing key or missing transport requires upload without consumption", async () => {
  const before = openedSockets;
  const beforeUsage = await usage();
  const key = process.env.OPENAI_API_KEY;
  const socket = globalThis.WebSocket;
  try {
    process.env.LOCAL_LISTENING_REALTIME = "false";
    await assertUpload(await POST(request(teacher.idToken, "Have a nice day.", "A1", "en")), 503);
    process.env.LOCAL_LISTENING_REALTIME = "true";
    delete process.env.OPENAI_API_KEY;
    await assertUpload(await POST(request(teacher.idToken)), 503);
    process.env.OPENAI_API_KEY = key;
    Reflect.deleteProperty(globalThis, "WebSocket");
    await assertUpload(await POST(request(teacher.idToken)), 503);
  } finally {
    globalThis.WebSocket = socket;
    process.env.OPENAI_API_KEY = key;
    process.env.LOCAL_LISTENING_REALTIME = "true";
  }
  assert.equal(openedSockets, before);
  assert.equal(speechCalls, 0);
  assert.equal(await usage(), beforeUsage);
});

test("production routes only the enabled listening languages to Realtime", async () => {
  const oldEnv = {
    NODE_ENV: process.env.NODE_ENV,
    READING_REALTIME_BOKMAL: process.env.READING_REALTIME_BOKMAL,
    LISTENING_REALTIME_BOKMAL: process.env.LISTENING_REALTIME_BOKMAL,
    LISTENING_REALTIME_LANGUAGES: process.env.LISTENING_REALTIME_LANGUAGES,
  };
  const beforeUsage = await usage();
  const beforeSockets = openedSockets;
  const beforeRealtime = realtimeCalls.length;
  Object.assign(process.env, { NODE_ENV: "production", READING_REALTIME_BOKMAL: "true", LISTENING_REALTIME_BOKMAL: "false" });
  try {
    delete process.env.LISTENING_REALTIME_LANGUAGES;
    for (const code of ["nb", "en", "pt-BR"]) {
      await assertUpload(await POST(request(teacher.idToken, "123.", "A1", code)), 503);
    }
    assert.equal(openedSockets, beforeSockets);
    assert.equal(await usage(), beforeUsage);
    assert.equal(realtimeCalls.length, beforeRealtime);

    process.env.LISTENING_REALTIME_LANGUAGES = "en";
    assert.equal(listeningRealtimeLanguage(projectId, "en"), "en");
    assert.equal(listeningRealtimeLanguage(projectId, "pt-BR"), undefined);
    process.env.LISTENING_REALTIME_LANGUAGES = "pt-BR";
    assert.equal(listeningRealtimeLanguage(projectId, "pt-BR"), "pt-BR");
    assert.equal(listeningRealtimeLanguage(projectId, "en"), undefined);
    process.env.LISTENING_REALTIME_LANGUAGES = "en, pt-BR, nb, nn";
    assert.equal(listeningRealtimeLanguage(projectId, "nb"), undefined);
    assert.equal(listeningRealtimeLanguage(projectId, "nn"), undefined);

    process.env.LISTENING_REALTIME_BOKMAL = "true";
    await assertMp3(await POST(request(teacher.idToken)));
    await assertMp3(await POST(request(teacher.idToken, "A short message.", "A1", "en")));
    await assertMp3(await POST(request(teacher.idToken, "Uma mensagem curta.", "A1", "pt-BR")));
    await assertUpload(await POST(request(teacher.idToken, "Ei kort melding.", "A1", "nn")), 422);
    assert.equal((await POST(request(pupil.idToken))).status, 403);
    assert.equal(speechCalls, 0);
    assert.equal(openedSockets, beforeSockets + 3);
    assert.equal(await usage(), beforeUsage + 3);
    assert.equal(realtimeCalls.length, beforeRealtime + 3);
    assert.deepEqual(realtimeCalls.slice(-2), ["A short message.", "Uma mensagem curta."]);
  } finally {
    for (const [key, value] of Object.entries(oldEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
