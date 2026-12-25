"use client";

import { useEffect, useRef, useState } from "react";
import type { SentenceSeg, TtsLang } from "./types";
import { speechHeaders } from "@/lib/audio/headers.client";
import { findLocalLessonVoice } from "@/lib/audio/localLessonVoice";
import { activeLessonSentenceIndex, lessonSentenceStartTime, readLessonSentenceStarts } from "@/lib/audio/lessonSentenceTiming";
import { segmentSentences } from "./audioHelpers";

type TextMode = "original" | "translation";

type LocalPlayback = {
    synth: SpeechSynthesis;
    voice: SpeechSynthesisVoice;
    sentences: SentenceSeg[];
    mode: TextMode | null;
    index: number;
    utterance?: SpeechSynthesisUtterance;
};

type Params = {
    spaceId?: string;
    assignmentId?: string;
    playbackRate: number;
    originalSegs: SentenceSeg[];
    translationSegs: SentenceSeg[];
    t: (key: string, values?: Record<string, unknown>) => string;
};

export function useAssignmentAudio({
    spaceId,
    assignmentId,
    playbackRate,
    originalSegs,
    translationSegs,
    t,
}: Params) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioRequest = useRef<AbortController | null>(null);
    const requestVersion = useRef(0);
    const sentenceStarts = useRef<number[] | undefined>(undefined);
    const localPlayback = useRef<LocalPlayback | null>(null);
    const currentRate = useRef(playbackRate);

    const [hasLocalAudio, setHasLocalAudio] = useState(false);
    const [ttsBusy, setTtsBusy] = useState<null | "original" | "translation">(null);
    const [ttsErr, setTtsErr] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [activeTextMode, setActiveTextMode] = useState<null | "original" | "translation">(null);
    const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(null);

    function stopAudio() {
        requestVersion.current += 1;
        audioRequest.current?.abort();
        audioRequest.current = null;
        sentenceStarts.current = undefined;
        setTtsBusy(null);
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }
        const local = localPlayback.current;
        localPlayback.current = null;
        local?.synth.cancel();
        setHasLocalAudio(false);

        setActiveSentenceIndex(null);
        setActiveTextMode(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
    }

    function pauseAudio() {
        const local = localPlayback.current;
        if (local) {
            local.synth.pause();
            setIsPlaying(false);
            return;
        }
        const a = audioRef.current;
        if (!a) return;
        a.pause();
    }

    function resumeAudio() {
        const local = localPlayback.current;
        if (local) {
            local.synth.resume();
            setIsPlaying(true);
            return;
        }
        const a = audioRef.current;
        if (!a) return;
        a.play().catch(() => { });
    }

    function seekToSentence(mode: "original" | "translation", idx: number) {
        const local = localPlayback.current;
        if (local) {
            if (local.mode === mode && local.sentences[idx]) speakLocalSentence(local, idx);
            return;
        }
        const a = audioRef.current;
        if (!a) return;

        const segs = mode === "translation" ? translationSegs : originalSegs;
        if (!segs[idx]) return;

        const d = a.duration;
        if (!d || !Number.isFinite(d)) return;

        const target = lessonSentenceStartTime(segs, idx, d, sentenceStarts.current);
        a.currentTime = Math.max(0, Math.min(d - 0.05, target));

        setActiveTextMode(mode);
        setActiveSentenceIndex(idx);

        if (a.paused) a.play().catch(() => { });
    }

    function replaySentence() {
        const local = localPlayback.current;
        if (local) {
            speakLocalSentence(local, local.index);
            return;
        }
        const a = audioRef.current;
        if (!a) return;

        if (activeTextMode && activeSentenceIndex != null) {
            seekToSentence(activeTextMode, activeSentenceIndex);
            return;
        }

        a.currentTime = Math.max(0, a.currentTime - 2.0);
        a.play().catch(() => { });
    }

    function prevSentence() {
        const local = localPlayback.current;
        if (local) {
            speakLocalSentence(local, Math.max(0, local.index - 1));
            return;
        }
        if (!audioRef.current || !activeTextMode) return;

        const segs = activeTextMode === "translation" ? translationSegs : originalSegs;
        if (!segs.length) return;

        const nextIdx = Math.max(0, (activeSentenceIndex ?? 0) - 1);
        seekToSentence(activeTextMode, nextIdx);
    }

    function nextSentence() {
        const local = localPlayback.current;
        if (local) {
            speakLocalSentence(local, Math.min(local.sentences.length - 1, local.index + 1));
            return;
        }
        if (!audioRef.current || !activeTextMode) return;

        const segs = activeTextMode === "translation" ? translationSegs : originalSegs;
        if (!segs.length) return;

        const nextIdx = Math.min(segs.length - 1, (activeSentenceIndex ?? 0) + 1);
        seekToSentence(activeTextMode, nextIdx);
    }

    function speakLocalSentence(local: LocalPlayback, index: number) {
        const utterance = new SpeechSynthesisUtterance(local.sentences[index].text);
        utterance.voice = local.voice;
        utterance.lang = local.voice.lang;
        utterance.rate = currentRate.current;
        const hadUtterance = !!local.utterance;
        local.utterance = utterance;
        local.index = index;
        if (hadUtterance) local.synth.cancel();
        if (local.synth.paused) local.synth.resume();
        setActiveSentenceIndex(local.mode ? index : null);
        setIsPlaying(true);
        const isCurrent = () => localPlayback.current === local && local.utterance === utterance;
        utterance.onend = () => {
            if (!isCurrent()) return;
            local.utterance = undefined;
            if (index + 1 < local.sentences.length) speakLocalSentence(local, index + 1);
            else stopAudio();
        };
        utterance.onerror = () => {
            if (!isCurrent()) return;
            stopAudio();
            setTtsErr(t("tts.localFailed"));
        };
        local.synth.speak(utterance);
    }

    function playLocalLesson(text: string, lang: TtsLang, mode: TextMode | null) {
        const { segs } = segmentSentences(text);
        if (!segs.length) return;
        stopAudio();
        setTtsErr(null);
        const synth = window.speechSynthesis;
        const voice = synth && findLocalLessonVoice(synth.getVoices(), lang);
        if (!voice || typeof SpeechSynthesisUtterance !== "function") {
            setTtsErr(t("tts.localUnavailable"));
            return;
        }
        const local: LocalPlayback = { synth, voice, sentences: segs, mode, index: 0 };
        localPlayback.current = local;
        setHasLocalAudio(true);
        setActiveTextMode(mode);
        speakLocalSentence(local, 0);
    }

    async function playTTS(
        text: string, lang: TtsLang, mode: "original" | "translation",
        options?: { purpose?: "teacher_feedback"; readingPassage?: boolean },
    ) {
        if (!assignmentId) return;

        const clean = text.trim();
        if (!clean) return;

        stopAudio();
        const controller = new AbortController();
        audioRequest.current = controller;
        const version = ++requestVersion.current;

        setTtsErr(null);
        setTtsBusy(mode);

        try {
            const res = await fetch("/api/tts", {
                signal: controller.signal,
                method: "POST",
                headers: await speechHeaders(),
                body: JSON.stringify({
                    lessonId: assignmentId,
                    spaceId,
                    purpose: options?.purpose,
                    readingPassage: options?.readingPassage || undefined,
                    lang,
                    text: clean,
                    voice: "marin",
                }),
            });

            const raw = await res.text();

            let data: unknown = {};
            try {
                data = raw ? JSON.parse(raw) : {};
            } catch {
                throw new Error(`TTS API returned non-JSON (HTTP ${res.status}): ${raw.slice(0, 200)}`);
            }

            const d = data as { error?: unknown; url?: unknown; sentenceStarts?: unknown };
            if (!res.ok) throw new Error(d?.error ? String(d.error) : `TTS error (HTTP ${res.status})`);

            const url = String(d?.url ?? "").trim();
            if (!url) throw new Error("TTS returned no url");
            if (controller.signal.aborted || version !== requestVersion.current) return;

            const a = new Audio(url);
            a.playbackRate = playbackRate;
            audioRef.current = a;
            sentenceStarts.current = options?.readingPassage ? readLessonSentenceStarts(d.sentenceStarts) : undefined;

            setActiveTextMode(mode);
            setActiveSentenceIndex(0);
            setCurrentTime(0);
            setDuration(0);

            a.addEventListener("ended", () => {
                if (audioRef.current !== a) return;
                setActiveSentenceIndex(null);
                setActiveTextMode(null);
            });

            await a.play();
        } catch (e: unknown) {
            if (controller.signal.aborted || version !== requestVersion.current) return;
            const m = (e as { message?: unknown })?.message;
            setTtsErr(typeof m === "string" ? m : t("tts.failed"));
            setActiveSentenceIndex(null);
            setActiveTextMode(null);
        } finally {
            if (version === requestVersion.current) {
                audioRequest.current = null;
                setTtsBusy(null);
            }
        }
    }

    useEffect(() => {
        // Some browsers load their installed voice list asynchronously.
        window.speechSynthesis?.getVoices();
    }, []);

    useEffect(() => {
        return () => {
            requestVersion.current += 1;
            audioRequest.current?.abort();
            audioRef.current?.pause();
            audioRef.current = null;
            const local = localPlayback.current;
            localPlayback.current = null;
            local?.synth.cancel();
        };
    }, [assignmentId]);

    useEffect(() => {
        currentRate.current = playbackRate;
        if (audioRef.current) audioRef.current.playbackRate = playbackRate;
    }, [playbackRate]);

    useEffect(() => {
        const a = audioRef.current;
        if (!a) return;

        const onPlay = () => setIsPlaying(true);
        const onPause = () => setIsPlaying(false);
        const onTime = () => setCurrentTime(a.currentTime || 0);
        const onMeta = () => setDuration(a.duration || 0);
        const onEnded = () => {
            setIsPlaying(false);
            setCurrentTime(a.duration || 0);
        };

        a.addEventListener("play", onPlay);
        a.addEventListener("pause", onPause);
        a.addEventListener("timeupdate", onTime);
        a.addEventListener("loadedmetadata", onMeta);
        a.addEventListener("ended", onEnded);

        setCurrentTime(a.currentTime || 0);
        setDuration(a.duration || 0);
        setIsPlaying(!a.paused);

        return () => {
            a.removeEventListener("play", onPlay);
            a.removeEventListener("pause", onPause);
            a.removeEventListener("timeupdate", onTime);
            a.removeEventListener("loadedmetadata", onMeta);
            a.removeEventListener("ended", onEnded);
        };
    }, [ttsBusy]);

    useEffect(() => {
        const a = audioRef.current;
        if (!a) return;

        const onTime = () => {
            const d = a.duration;
            if (!d || !Number.isFinite(d)) return;

            const segs = activeTextMode === "translation" ? translationSegs : originalSegs;
            if (!segs.length) return;

            const idx = activeLessonSentenceIndex(segs, a.currentTime, d, sentenceStarts.current);

            setActiveSentenceIndex((prev) => (prev === idx ? prev : idx));
        };

        a.addEventListener("timeupdate", onTime);
        return () => a.removeEventListener("timeupdate", onTime);
    }, [activeTextMode, originalSegs, translationSegs]);

    return {
        audioRef,
        hasLocalAudio,
        ttsBusy,
        ttsErr,
        setTtsBusy,
        setTtsErr,
        isPlaying,
        currentTime,
        duration,
        activeTextMode,
        activeSentenceIndex,
        stopAudio,
        pauseAudio,
        resumeAudio,
        seekToSentence,
        replaySentence,
        prevSentence,
        nextSentence,
        playTTS,
        playLocalLesson,
    };
}
