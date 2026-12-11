import { QUIZ_DEFAULT_TIMINGS } from "./quizDefaults";

export type Question = {
  question: string;
  options: string[];
  correctIndex?: number;
  explanation?: string;
};

export type ScoreRow = {
  participantId: string;
  alias: string;
  emoji: string;
  score: number;
  correct: number;
  totalQuestions: number;
};

export type QuizParticipant = {
  id: string;
  alias: string;
  emoji: string;
};

export type SessionView = {
  id: string;
  code: string;
  status: "lobby" | "active" | "finished";
  mode: "manual" | "auto";
  title: string;
  description: string;
  currentIndex: number;
  showAnswer: boolean;
  questionStartedAt: number | null;
  answerShownAt: number | null;
  phase: "answer" | "reveal" | "results" | "next";
  phaseStartedAt: number | null;
  answerSeconds: number;
  revealSeconds: number;
  resultsSeconds: number;
  nextSeconds: number;
  questions: Question[];
  participantCount: number;
  participants: QuizParticipant[];
  currentAnswerCount: number;
  counts: Record<string, number>;
  scores: ScoreRow[];
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function safeString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function normalizeSession(value: unknown, participantFallback: string): SessionView | null {
  if (!isRecord(value)) return null;
  const session = isRecord(value.session) ? value.session : {};
  const questions = Array.isArray(session.questions) ? session.questions : [];
  const scores = Array.isArray(session.scores) ? session.scores : [];
  const participants = Array.isArray(session.participants) ? session.participants : [];
  return {
    id: safeString(session.id),
    code: safeString(session.code),
    status: session.status === "active" || session.status === "finished" ? session.status : "lobby",
    mode: session.mode === "auto" ? "auto" : "manual",
    title: safeString(session.title, "321 quiz"),
    description: safeString(session.description),
    currentIndex: typeof session.currentIndex === "number" ? session.currentIndex : 0,
    showAnswer: session.showAnswer === true,
    questionStartedAt: typeof session.questionStartedAt === "number" ? session.questionStartedAt : null,
    answerShownAt: typeof session.answerShownAt === "number" ? session.answerShownAt : null,
    phase: session.phase === "reveal" || session.phase === "results" || session.phase === "next" ? session.phase : "answer",
    phaseStartedAt: typeof session.phaseStartedAt === "number" ? session.phaseStartedAt : null,
    answerSeconds: typeof session.answerSeconds === "number" ? session.answerSeconds : QUIZ_DEFAULT_TIMINGS.answerSeconds,
    revealSeconds: typeof session.revealSeconds === "number" ? session.revealSeconds : QUIZ_DEFAULT_TIMINGS.revealSeconds,
    resultsSeconds: typeof session.resultsSeconds === "number" ? session.resultsSeconds : QUIZ_DEFAULT_TIMINGS.resultsSeconds,
    nextSeconds: typeof session.nextSeconds === "number" ? session.nextSeconds : QUIZ_DEFAULT_TIMINGS.nextSeconds,
    questions: questions.filter(isRecord).map((q) => ({
      question: safeString(q.question),
      options: Array.isArray(q.options) ? q.options.map((item) => safeString(item)).filter(Boolean) : [],
      correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : undefined,
      explanation: safeString(q.explanation),
    })),
    participantCount: typeof session.participantCount === "number" ? session.participantCount : 0,
    participants: participants.filter(isRecord).map((participant) => ({
      id: safeString(participant.id),
      alias: safeString(participant.alias, participantFallback),
      emoji: safeString(participant.emoji),
    })).filter((participant) => participant.id && participant.alias),
    currentAnswerCount: typeof session.currentAnswerCount === "number" ? session.currentAnswerCount : 0,
    counts: isRecord(session.counts) ? Object.fromEntries(Object.entries(session.counts).map(([key, count]) => [key, typeof count === "number" ? count : 0])) : {},
    scores: scores.filter(isRecord).map((score) => ({
      participantId: safeString(score.participantId),
      alias: safeString(score.alias, participantFallback),
      emoji: safeString(score.emoji),
      score: typeof score.score === "number" ? score.score : 0,
      correct: typeof score.correct === "number" ? score.correct : 0,
      totalQuestions: typeof score.totalQuestions === "number" ? score.totalQuestions : 0,
    })),
  };
}


export type QuizDisplayAction = "showAnswer" | "showResults" | "countdown" | "next" | "finish";
export function quizDisplayAction(session: SessionView): QuizDisplayAction {
  if (session.phase === "answer" && !session.showAnswer) return "showAnswer";
  if (session.phase === "reveal" || session.phase === "answer") return "showResults";
  if (session.phase === "results") return session.currentIndex + 1 >= session.questions.length ? "finish" : "countdown";
  return "next";
}
export function quizPhaseSeconds(session: SessionView): number {
  return session.phase === "next" ? session.nextSeconds : session.phase === "results" ? session.resultsSeconds : session.phase === "reveal" ? session.revealSeconds : session.answerSeconds;
}
export function quizSecondsLeft(session: SessionView | null, now: number): number | null {
  if (!session || session.status !== "active") return null;
  const started = session.phaseStartedAt ?? (session.showAnswer ? session.answerShownAt : session.questionStartedAt);
  return started === null ? null : Math.max(0, quizPhaseSeconds(session) - Math.floor(Math.max(0, now - started) / 1000));
}
