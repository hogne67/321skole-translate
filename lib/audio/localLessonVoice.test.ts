import assert from "node:assert/strict";
import { test } from "node:test";
import { findLocalLessonVoice } from "./localLessonVoice";
import { splitReadAloudSentences } from "./lessonSentenceTiming";

test("the player keeps Norwegian calendar dates together and still splits after years", () => {
    assert.deepEqual(splitReadAloudSentences("17. mai er en fridag. Vi har fri 1. mai også. Det var i 1814. Neste setning."), [
        "17. mai er en fridag.", "Vi har fri 1. mai også.", "Det var i 1814.", "Neste setning.",
    ]);
});

function voice(lang: string, localService: boolean): SpeechSynthesisVoice {
    return { lang, localService, default: false, name: lang, voiceURI: lang };
}

test("uses a local Bokmål voice for legacy Norwegian language codes", () => {
    const local = voice("nb-NO", true);
    assert.equal(findLocalLessonVoice([voice("no", false), local], "no"), local);
});

test("prefers the requested locale among local voices", () => {
    const brazil = voice("pt-BR", true);
    assert.equal(findLocalLessonVoice([voice("pt-PT", true), brazil], "pt_BR"), brazil);
});

test("rejects remote voices and voices in other languages", () => {
    assert.equal(findLocalLessonVoice([voice("nb-NO", false), voice("en-US", true)], "nb"), undefined);
});

test("prefers Brazilian Portuguese for the app locale but respects an explicit region", () => {
    const portugal = voice("pt-PT", true);
    const brazil = voice("pt-BR", true);
    assert.equal(findLocalLessonVoice([portugal, brazil], "pt"), brazil);
    assert.equal(findLocalLessonVoice([brazil, portugal], "pt-PT"), portugal);
});

test("waits for an explicitly local voice without substituting the UI language", () => {
    const unknown = { ...voice("de-DE", true), localService: undefined } as unknown as SpeechSynthesisVoice;
    assert.equal(findLocalLessonVoice([], "de"), undefined);
    assert.equal(findLocalLessonVoice([unknown, voice("nb-NO", true)], "de"), undefined);
    assert.equal(findLocalLessonVoice([voice("en", true)], ""), undefined);
});
