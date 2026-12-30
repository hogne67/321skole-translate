"use client";

import { useEffect, useRef, useState } from "react";
import type { SentenceSeg, TtsLang } from "./types";
import { speechHeaders } from "@/lib/audio/headers.client";
import { canPlayApprovedReadingOnDevice } from "@/lib/audio/approvedReadingFallback";
import { useLocalReadAloud } from "@/lib/audio/useLocalReadAloud";
import { activeLessonSentenceIndex, lessonSentenceStartTime, readLessonSentenceStarts } from "@/lib/audio/lessonSentenceTiming";

type TextMode = "original" | "translation";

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
    const local = useLocalReadAloud<TextMode | null>(JSON.stringify([spaceId, assignmentId]), playbackRate);
    const [ttsBusy, setTtsBusy] = useState<null | "original" | "translation">(null);
    const [ttsErr, setTtsErr] = useState<string | null>(null);
    const [filePlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [fileMode, setActiveTextMode] = useState<TextMode | null>(null);
    const [fileIndex, setActiveSentenceIndex] = useState<number | null>(null);
    const activeTextMode = local.playback ? local.playback.mode : fileMode;
    const activeSentenceIndex = local.playback ? (local.playback.mode ? local.playback.index : null) : fileIndex;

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
        local.stop();

        setActiveSentenceIndex(null);
        setActiveTextMode(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
    }

    function pauseAudio() {
        if (local.playback) return local.pause();
        const a = audioRef.current;
        if (!a) return;
        a.pause();
    }

    function resumeAudio() {
        if (local.playback) return local.resume();
        const a = audioRef.current;
        if (!a) return;
        a.play().catch(() => { });
    }

    function seekToSentence(mode: "original" | "translation", idx: number) {
        if (local.playback) {
            if (mode === local.playback.mode) local.seek(idx);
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
        if (local.playback) return local.seek(local.playback.index);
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
        if (local.playback) return local.seek(Math.max(0, local.playback.index - 1));
        if (!audioRef.current || !activeTextMode) return;

        const segs = activeTextMode === "translation" ? translationSegs : originalSegs;
        if (!segs.length) return;

        const nextIdx = Math.max(0, (activeSentenceIndex ?? 0) - 1);
        seekToSentence(activeTextMode, nextIdx);
    }

    function nextSentence() {
        if (local.playback) return local.seek(Math.min(local.playback.count - 1, local.playback.index + 1));
        if (!audioRef.current || !activeTextMode) return;

        const segs = activeTextMode === "translation" ? translationSegs : originalSegs;
        if (!segs.length) return;

        const nextIdx = Math.min(segs.length - 1, (activeSentenceIndex ?? 0) + 1);
        seekToSentence(activeTextMode, nextIdx);
    }

    function playLocalLesson(text: string, lang: TtsLang, mode: TextMode | null) {
        stopAudio();
        setTtsErr(null);
        local.read(text, lang, mode);
    }

    async function playApprovedReading(text: string, lang: TtsLang, mode: TextMode) {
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
                    readingPassage: true,
                    lang,
                    text: clean,
                    voice: "marin",
                }),
            });

            if (controller.signal.aborted || version !== requestVersion.current) return;
            if (canPlayApprovedReadingOnDevice(res)) {
                playLocalLesson(clean, lang, mode);
                return;
            }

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
            sentenceStarts.current = readLessonSentenceStarts(d.sentenceStarts);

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
        return () => {
            requestVersion.current += 1;
            audioRequest.current?.abort();
            audioRef.current?.pause();
            audioRef.current = null;
        };
    }, [spaceId, assignmentId]);

    useEffect(() => {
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
        hasLocalAudio: !!local.playback,
        ttsBusy,
        ttsErr: local.error ?? ttsErr,
        setTtsBusy,
        setTtsErr,
        isPlaying: local.playback ? !local.playback.paused : filePlaying,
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
        playApprovedReading,
        playLocalLesson,
    };
}
