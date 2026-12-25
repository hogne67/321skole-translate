function voiceLanguage(code: string): string {
    return code.trim().replaceAll("_", "-").toLowerCase().replace(/^no(?=-|$)/, "nb");
}

export function findLocalLessonVoice(voices: SpeechSynthesisVoice[], language: string) {
    const requested = voiceLanguage(language);
    if (!requested) return undefined;
    const base = requested.split("-")[0];
    const local = voices.filter((voice) => voice.localService === true);
    return local.find((voice) => voiceLanguage(voice.lang) === requested)
        ?? local.find((voice) => voiceLanguage(voice.lang).split("-")[0] === base);
}
