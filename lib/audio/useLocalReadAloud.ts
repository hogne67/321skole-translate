"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { splitReadAloudSentences } from "./lessonSentenceTiming";
import { findLocalLessonVoice } from "./localLessonVoice";

type Playback<Mode> = { mode: Mode; index: number; count: number; paused: boolean };

type Run = {
    synth: SpeechSynthesis;
    utterance?: SpeechSynthesisUtterance;
    stopWaiting?: () => void;
    seek?: (index: number) => void;
};

// Stop only speech started here. Invalidate callbacks before cancel(), which
// can fire an error synchronously or long after a new utterance has started.
function cancel(run: Run | null) {
    run?.stopWaiting?.();
    if (run?.utterance) run.synth.cancel();
}

export function useLocalReadAloud<Mode = string>(scope: string, rate = 1) {
    const t = useTranslations("studentAssignment.tts");
    const locale = useLocale();
    const current = useRef<Run | null>(null);
    const speed = useRef(rate);
    const [playback, setPlayback] = useState<Playback<Mode> | null>(null);
    const [waiting, setWaiting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => { speed.current = rate; }, [rate]);

    useEffect(() => {
        // Warm the list before the first click, especially on Chromium.
        try { window.speechSynthesis?.getVoices(); } catch { /* Retry when the reader presses play. */ }
        setPlayback(null);
        setWaiting(false);
        setError(null);
        return () => {
            const run = current.current;
            current.current = null;
            cancel(run);
        };
    }, [scope]);

    function stop() {
        const run = current.current;
        current.current = null;
        cancel(run);
        setPlayback(null);
        setWaiting(false);
        setError(null);
    }

    function read(text: string, language: string, mode: Mode) {
        stop();
        const parts = splitReadAloudSentences(text);
        if (!parts.length) return;
        const code = language.trim().replaceAll("_", "-");
        const missingVoice = () => {
            let name = code;
            try {
                name = new Intl.DisplayNames([locale], { type: "language" }).of(code) || code;
            } catch { /* Keep the original language code on older devices. */ }
            return t("localUnavailable", { language: name });
        };
        const synth = window.speechSynthesis;
        if (!synth || typeof SpeechSynthesisUtterance !== "function") {
            setError(missingVoice());
            return;
        }
        const run: Run = { synth };
        current.current = run;

        function fail() {
            if (current.current !== run) return;
            stop();
            setError(t("localFailed"));
        }

        function start(finalAttempt = false) {
            if (current.current !== run || run.seek) return;
            try {
                const voice = findLocalLessonVoice(synth.getVoices(), language);
                if (!voice) {
                    if (finalAttempt) {
                        stop();
                        setError(missingVoice());
                    }
                    return;
                }
                run.stopWaiting?.();
                setWaiting(false);

                const speak = (index: number) => {
                    if (current.current !== run || !parts[index]) return;
                    try {
                        const next = new SpeechSynthesisUtterance(parts[index]);
                        next.voice = voice;
                        next.lang = next.voice.lang;
                        next.rate = speed.current;
                        const previous = run.utterance;
                        run.utterance = next;
                        if (previous) synth.cancel();
                        if (synth.paused) synth.resume();
                        const active = () => current.current === run && run.utterance === next;
                        next.onend = () => {
                            if (!active()) return;
                            run.utterance = undefined;
                            if (index + 1 < parts.length) speak(index + 1);
                            else stop();
                        };
                        next.onerror = () => { if (active()) fail(); };
                        setPlayback({ mode, index, count: parts.length, paused: false });
                        synth.speak(next);
                    } catch { fail(); }
                };

                run.seek = speak;
                speak(0);
            } catch { fail(); }
        }

        start();
        if (current.current !== run || run.seek) return;
        // Some browsers first report no voices, or only their online ones.
        setWaiting(true);
        const onVoices = () => start();
        const timeout = window.setTimeout(() => start(true), 1100);
        run.stopWaiting = () => {
            window.clearTimeout(timeout);
            synth.removeEventListener("voiceschanged", onVoices);
            run.stopWaiting = undefined;
        };
        synth.addEventListener("voiceschanged", onVoices);
    }

    function pause() {
        current.current?.synth.pause();
        setPlayback(value => value && { ...value, paused: true });
    }

    function resume() {
        current.current?.synth.resume();
        setPlayback(value => value && { ...value, paused: false });
    }

    return {
        playback, waiting, error, read, stop, pause, resume,
        seek: (index: number) => current.current?.seek?.(index),
    };
}
