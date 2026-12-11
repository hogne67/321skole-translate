"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useTranslations } from "next-intl";
import { QUIZ_DEFAULT_TIMINGS } from "@/lib/live/quizDefaults";
import QuizScreen from "@/components/live/quiz/QuizScreen";
import { isRecord, normalizeSession, quizSecondsLeft, type Question, type SessionView } from "@/lib/live/quizDisplay";

type LiveAudioPhase = "idle" | "question" | "reveal" | "results" | "next" | "finished";

function getSpeechLang(locale: string) {
  if (locale === "en") return "en-US";
  if (locale === "pt") return "pt-PT";
  return "nb-NO";
}

function getSpeechText(question: Question) {
  const options = question.options
    .map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`)
    .join(". ");
  return `${question.question}. ${options ? `${options}.` : ""}`;
}

function useLiveBackgroundAudio(phase: LiveAudioPhase, enabled: boolean) {
  const audioRef = useRef<Partial<Record<LiveAudioPhase, HTMLAudioElement>>>({});

  const getTracks = useCallback((): Partial<Record<LiveAudioPhase, { src: string; loop: boolean; volume: number }>> => ({
    question: { src: "/audio/live/Quiz%20Question%20Loop.mp3", loop: true, volume: 0.06 },
    reveal: { src: "/audio/live/quiz-reveal-loop.mp3", loop: true, volume: 0.06 },
    results: { src: "/audio/live/quiz-results-loop.mp3", loop: true, volume: 0.06 },
    next: { src: "/audio/live/quiz-countdown-loop.mp3", loop: true, volume: 0.06 },
    finished: { src: "/audio/live/quiz-finish-sting.mp3", loop: false, volume: 0.1 },
  }), []);

  const getAudio = useCallback((nextPhase: LiveAudioPhase) => {
    if (typeof window === "undefined") return null;
    const track = getTracks()[nextPhase];
    if (!track) return null;
    if (!audioRef.current[nextPhase]) {
      const audio = new Audio(track.src);
      audio.loop = track.loop;
      audio.volume = track.volume;
      audio.preload = "auto";
      audioRef.current[nextPhase] = audio;
    }
    return audioRef.current[nextPhase] ?? null;
  }, [getTracks]);

  const stop = useCallback(() => {
    Object.values(audioRef.current).forEach((audio) => {
      if (!audio) return;
      audio.pause();
      audio.currentTime = 0;
    });
  }, []);

  const ensureStarted = useCallback(async () => {
    const phases: LiveAudioPhase[] = ["question", "reveal", "results", "next", "finished"];
    await Promise.all(phases.map(async (nextPhase) => {
      const audio = getAudio(nextPhase);
      if (!audio) return;
      audio.muted = true;
      await audio.play().catch(() => undefined);
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
    }));
  }, [getAudio]);

  useEffect(() => {
    if (!enabled || phase === "idle") {
      stop();
      return;
    }
    const activeAudio = getAudio(phase);
    Object.entries(audioRef.current).forEach(([key, audio]) => {
      if (!audio || key === phase) return;
      audio.pause();
      audio.currentTime = 0;
    });
    if (activeAudio) {
      if (!activeAudio.loop) activeAudio.currentTime = 0;
      void activeAudio.play().catch(() => undefined);
    }
  }, [enabled, getAudio, phase, stop]);

  useEffect(() => {
    return stop;
  }, [stop]);

  return { ensureStarted, stop };
}

export default function QuizSessionDisplayPage() {
  const params = useParams<{ locale: string; sessionId: string }>();
  const router = useRouter();
  const locale = params.locale;
  const t = useTranslations("teacherBoardIndex.quizScreen");
  const copy = useMemo(() => ({ participantFallback: t("participantFallback"), fetchFailed: t("fetchFailed"), loginControl: t("loginControl"), controlFailed: t("controlFailed"), loginDisplay: t("loginDisplay") }), [t]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(timer); }, []);
  const sessionId = params.sessionId;
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<SessionView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [answerSeconds, setAnswerSeconds] = useState<number>(QUIZ_DEFAULT_TIMINGS.answerSeconds);
  const [revealSeconds, setRevealSeconds] = useState<number>(QUIZ_DEFAULT_TIMINGS.revealSeconds);
  const [resultsSeconds, setResultsSeconds] = useState<number>(QUIZ_DEFAULT_TIMINGS.resultsSeconds);
  const [nextSeconds, setNextSeconds] = useState<number>(QUIZ_DEFAULT_TIMINGS.nextSeconds);
  const [timingDirty, setTimingDirty] = useState(false);
  const [liveAudioEnabled, setLiveAudioEnabled] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const question = session?.questions[session.currentIndex] ?? null;
  const audioPhase: LiveAudioPhase = !session
    ? "idle"
    : session.status === "finished"
      ? "finished"
      : session.status !== "active"
        ? "idle"
        : session.phase === "answer"
          ? "question"
          : session.phase;
  const liveAudio = useLiveBackgroundAudio(audioPhase, liveAudioEnabled);
  const joinUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/${locale}/quiz/${sessionId}`;
  }, [locale, sessionId]);
  const liveUrlText = useMemo(() => {
    if (typeof window === "undefined") return "/live";
    return `${window.location.host}/live`;
  }, []);

  const secondsLeft = quizSecondsLeft(session, now);

  const load = useCallback(async () => {
    const current = auth.currentUser ?? user;
    if (!current) return;
    const token = await current.getIdToken();
    const res = await fetch(`/api/quiz-sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as unknown;
    if (!res.ok) {
      setError(isRecord(data) && typeof data.error === "string" ? data.error : copy.fetchFailed);
      return;
    }
    const nextSession = normalizeSession(data, copy.participantFallback);
    setSession(nextSession);
    if (nextSession?.status === "lobby" && !timingDirty) {
      setAnswerSeconds(nextSession.answerSeconds);
      setRevealSeconds(nextSession.revealSeconds);
      setResultsSeconds(nextSession.resultsSeconds);
      setNextSeconds(nextSession.nextSeconds);
    }
    setError("");
  }, [copy.fetchFailed, copy.participantFallback, sessionId, timingDirty, user]);

  useEffect(() => onAuthStateChanged(auth, current => { setUser(current); setAuthReady(true); }), []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 900);
    return () => window.clearInterval(timer);
  }, [load]);

  const control = useCallback(async (action: string, mode?: "manual" | "auto") => {
    const current = auth.currentUser ?? user;
    if (!current) {
      setError(copy.loginControl);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const token = await current.getIdToken();
      const res = await fetch(`/api/quiz-sessions/${encodeURIComponent(sessionId)}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action, mode, answerSeconds, revealSeconds, resultsSeconds, nextSeconds }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: unknown };
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : copy.controlFailed);
      await load();
      if (action === "settings" || action === "start") setTimingDirty(false);
    } catch (event) {
      setError(event instanceof Error ? event.message : copy.controlFailed);
    } finally {
      setBusy(false);
    }
  }, [answerSeconds, copy.controlFailed, copy.loginControl, load, nextSeconds, resultsSeconds, revealSeconds, sessionId, user]);

  useEffect(() => {
    if (!joinUrl) return;
    import("qrcode")
      .then((mod) => mod.default.toDataURL(joinUrl, { margin: 1, scale: 8 }))
      .then(setQrUrl)
      .catch(() => setQrUrl(""));
  }, [joinUrl]);

  function closeDisplay() {
    if (window.opener) {
      window.close();
      return;
    }
    router.push(`/${locale}/content`);
  }

  const toggleLiveAudio = useCallback(() => {
    setLiveAudioEnabled((current) => {
      if (current) {
        liveAudio.stop();
        return false;
      }
      void liveAudio.ensureStarted();
      return true;
    });
  }, [liveAudio]);

  const speakCurrentQuestion = useCallback(() => {
    if (!question || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(getSpeechText(question));
    utterance.lang = getSpeechLang(locale);
    utterance.rate = 0.92;
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    synth.speak(utterance);
  }, [locale, question]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [session?.currentIndex, session?.phase]);

  useEffect(() => {
    if (!session || session.mode !== "auto" || session.status !== "active" || busy) return;
    if (session.phase === "answer" && session.phaseStartedAt && Date.now() - session.phaseStartedAt >= session.answerSeconds * 1000) {
      void control("showAnswer");
      return;
    }
    if (session.phase === "reveal" && session.phaseStartedAt && Date.now() - session.phaseStartedAt >= session.revealSeconds * 1000) {
      void control("showResults");
      return;
    }
    if (session.phase === "results" && session.phaseStartedAt && Date.now() - session.phaseStartedAt >= session.resultsSeconds * 1000) {
      void control(session.currentIndex + 1 >= session.questions.length ? "finish" : "countdown");
      return;
    }
    if (session.phase === "next" && session.phaseStartedAt && Date.now() - session.phaseStartedAt >= session.nextSeconds * 1000) {
      void control("next");
    }
  }, [busy, control, session]);

  if (!authReady) return <main className="quiz-screen"><div className="quiz-screen-loading"><p>{t("loading")}</p></div></main>;
  if (!user) return <main className="quiz-screen"><div className="quiz-screen-loading"><p>{copy.loginDisplay}</p></div></main>;
  return <QuizScreen session={session} error={error} busy={busy} secondsLeft={secondsLeft} qrUrl={qrUrl} liveUrlText={liveUrlText}
    timings={{ answerSeconds, revealSeconds, resultsSeconds, nextSeconds }} timingDirty={timingDirty}
    onTiming={(key, value) => { setTimingDirty(true); if (key === "answerSeconds") setAnswerSeconds(value); else if (key === "revealSeconds") setRevealSeconds(value); else if (key === "resultsSeconds") setResultsSeconds(value); else setNextSeconds(value); }}
    onControl={(action, mode) => { void control(action, mode); }} onClose={closeDisplay}
    audioEnabled={liveAudioEnabled} onAudio={toggleLiveAudio} speaking={isSpeaking} onSpeak={speakCurrentQuestion} />;
}
