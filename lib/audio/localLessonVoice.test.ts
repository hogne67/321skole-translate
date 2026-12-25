import assert from "node:assert/strict";
import { test } from "node:test";
import { findLocalLessonVoice } from "./localLessonVoice";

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
