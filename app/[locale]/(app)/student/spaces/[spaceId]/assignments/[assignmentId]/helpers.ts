import { normalizeAudioLanguage } from "@/lib/audio/language";
import { sanitizePercentageWorksheet } from "@/lib/math/percentage/worksheet";
import { sanitizeEquationWorksheet } from "@/lib/math/equations/worksheet";
import { sanitizeAlgebraWorksheet } from "@/lib/math/algebra/worksheet";
import { sanitizePowersWorksheet } from "@/lib/math/powers/worksheet";
import { sanitizeFactorizationWorksheet } from "@/lib/math/factorization/worksheet";
import { sanitizePlaceValueWorksheet } from "@/lib/math/place-value/worksheet";
import { sanitizeWordProblemsWorksheet } from "@/lib/math/word-problems/worksheet";
import { sanitizeVolumeWorksheet } from "@/lib/math/volume/worksheet";
import { sanitizePythagorasWorksheet } from "@/lib/math/pythagoras/worksheet";
import { sanitizeSequencesWorksheet } from "@/lib/math/sequences/worksheet";
import { sanitizeOrderOperationsWorksheet } from "@/lib/math/order-operations/worksheet";
import { sanitizeFunctionsWorksheet } from "@/lib/math/functions/worksheet";
import { sanitizeAnglesWorksheet } from "@/lib/math/angles/worksheet";
import { sanitizeProbabilityWorksheet } from "@/lib/math/probability/worksheet";
import { sanitizeScaleWorksheet } from "@/lib/math/scale/worksheet";
import { sanitizeCoordinatesWorksheet } from "@/lib/math/coordinates/worksheet";
import { sanitizeStatisticsWorksheet } from "@/lib/math/statistics/worksheet";
import { sanitizeClockWorksheet } from "@/lib/math/clock/worksheet";
import { sanitizeNumberLineWorksheet } from "@/lib/math/number-line/worksheet";
import { sanitizeComparisonWorksheet } from "@/lib/math/comparison/worksheet";
import type {
    AssignmentDoc,
    Lesson,
    SubmissionStatus,
    Task,
    TtsLang,
} from "./types";

export function isPermissionDenied(e: unknown) {
    const err = e as { code?: unknown; message?: unknown };
    const code = String(err?.code ?? "").toLowerCase();
    const msg = String(err?.message ?? "").toLowerCase();
    return (
        code.includes("permission-denied") ||
        code.includes("permission_denied") ||
        msg.includes("missing or insufficient permissions") ||
        msg.includes("insufficient permissions")
    );
}

export function safeTasksArray(tasks: unknown): Task[] {
    if (Array.isArray(tasks)) return tasks.map(normalizeTask);
    if (typeof tasks === "string") {
        try {
            const parsed: unknown = JSON.parse(tasks);
            return Array.isArray(parsed) ? parsed.map(normalizeTask) : [];
        } catch {
            return [];
        }
    }
    return [];
}

function normalizeTask(task: unknown): Task {
    if (!task || typeof task !== "object" || Array.isArray(task)) return {};

    const next = { ...(task as Task) };
    const rawOptions = (task as { options?: unknown }).options;
    if (typeof rawOptions === "string") {
        try {
            const parsed: unknown = JSON.parse(rawOptions);
            next.options = Array.isArray(parsed) ? parsed : [rawOptions];
        } catch {
            next.options = [rawOptions];
        }
    } else if (rawOptions && typeof rawOptions === "object" && !Array.isArray(rawOptions)) {
        next.options = Object.entries(rawOptions as Record<string, unknown>)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([, value]) => value);
    }

    return next;
}

export function getStableTaskId(t: Task, idx: number): string {
    if (t?.id != null && String(t.id).trim()) return String(t.id).trim();

    const orderPart = t?.order != null ? String(t.order) : "x";
    const promptPart = typeof t?.prompt === "string" ? t.prompt.trim().slice(0, 80) : "";
    if (promptPart) return `${orderPart}__${promptPart}`;

    return `${orderPart}__idx${idx}`;
}

export function toTtsLang(lang: string): TtsLang {
    return normalizeAudioLanguage(lang || "no");
}

export function hasSnapshotContent(a: AssignmentDoc | null): boolean {
    if (!a) return false;
    const hasText = String(a.sourceText ?? a.text ?? "").trim().length > 0;
    const hasTasks = safeTasksArray(a.tasks).length > 0;
    const hasImage = String(a.coverImageUrl ?? "").trim().length > 0;
    const hasMathWorksheet = !!a.mathWorksheet && typeof a.mathWorksheet === "object";
    const hasFractionWorksheet = !!a.fractionWorksheet && typeof a.fractionWorksheet === "object";
    const hasArithmeticWorksheet = !!a.arithmeticWorksheet && typeof a.arithmeticWorksheet === "object";
    const hasPodcastWorkshop = !!a.podcastWorkshopConfig && typeof a.podcastWorkshopConfig === "object";
    const isPodcastWorkshop =
        String(a.lessonType ?? "").trim().toLowerCase() === "podcast_workshop" ||
        String(a.taskType ?? "").trim().toLowerCase() === "podcast_workshop" ||
        String(a.contentType ?? "").trim().toLowerCase() === "podcast_workshop";

    if (isPodcastWorkshop && !hasPodcastWorkshop) return false;

    return hasText || hasTasks || hasImage || hasMathWorksheet || hasFractionWorksheet || hasArithmeticWorksheet || hasPodcastWorkshop || !!a.measurementWorksheet || !!a.lengthWorksheet || !!sanitizeAlgebraWorksheet(a.mathWorksheet) || !!sanitizePowersWorksheet(a.mathWorksheet) || !!sanitizeFactorizationWorksheet(a.mathWorksheet) || !!sanitizePlaceValueWorksheet(a.mathWorksheet) || !!sanitizeWordProblemsWorksheet(a.mathWorksheet) || !!sanitizeVolumeWorksheet(a.mathWorksheet) || !!sanitizePythagorasWorksheet(a.mathWorksheet) || !!sanitizeSequencesWorksheet(a.mathWorksheet) || !!sanitizeOrderOperationsWorksheet(a.mathWorksheet) || !!sanitizeFunctionsWorksheet(a.mathWorksheet) || !!sanitizeAnglesWorksheet(a.mathWorksheet) || !!sanitizeProbabilityWorksheet(a.mathWorksheet) || !!sanitizeScaleWorksheet(a.mathWorksheet) || !!sanitizeCoordinatesWorksheet(a.mathWorksheet) || !!sanitizeStatisticsWorksheet(a.mathWorksheet) || !!sanitizeClockWorksheet(a.mathWorksheet) || !!sanitizeNumberLineWorksheet(a.mathWorksheet) || !!sanitizeComparisonWorksheet(a.mathWorksheet) || !!sanitizePercentageWorksheet(a.mathWorksheet) || !!sanitizeEquationWorksheet(a.mathWorksheet);
}

export function assignmentToLesson(a: AssignmentDoc): Lesson {
    return {
        title: a.title,
        level: a.level,
        topic: a.topic,
        language: a.language,
        sourceText: a.sourceText,
        text: a.text,
        textType: a.textType ?? a.texttype,
        highFrequencyWord: a.highFrequencyWord,
        highFrequencyReadingSentences: a.highFrequencyReadingSentences,
        highFrequencyExplanation: a.highFrequencyExplanation,
        tasks: a.tasks,
        coverImageUrl: a.coverImageUrl,
        learningPosterAttachments: a.learningPosterAttachments,
        imageTasks: a.imageTasks,
        status: a.status,
        lessonType: a.lessonType,
        taskType: a.taskType,
        readingTestConfig: a.readingTestConfig ?? null,
        textSize: a.textSize,
        allowAnswerPaste: a.allowAnswerPaste,
        mathWorksheet: a.mathWorksheet ?? null,
        fractionWorksheet: a.fractionWorksheet ?? null,
        arithmeticWorksheet: a.arithmeticWorksheet ?? null,
        lengthWorksheet: a.lengthWorksheet ?? null,
        measurementWorksheet: a.measurementWorksheet ?? null,
        mathType: a.mathType,
        contentType: a.contentType,
        audioReadingEnabled: a.audioReadingEnabled,
        audioReadingRequired: a.audioReadingRequired,
        podcastWorkshopConfig: a.podcastWorkshopConfig,
    };
}

export function normalizeStatus(s: unknown): SubmissionStatus {
    const raw = String(s ?? "").trim();
    if (!raw) return "";

    const lowered = raw.toLowerCase();
    const compact = lowered.replace(/[\s_-]+/g, "");

    if (compact === "needswork") return "needs_work";
    if (compact === "reviewed") return "reviewed";
    if (compact === "approved") return "approved";
    if (compact === "submitted") return "submitted";
    if (compact === "draft") return "draft";
    if (compact === "rejected") return "rejected";

    return lowered as SubmissionStatus;
}

export function isFinalSubmissionStatus(status: SubmissionStatus): boolean {
    const s = normalizeStatus(status);
    return s === "submitted" || s === "reviewed" || s === "approved";
}

export function formatSeconds(totalSeconds: number): string {
    const secs = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(secs / 60);
    const rest = secs % 60;
    return `${String(mins).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export function stripUndefinedDeep<T>(value: T): T {
    if (value === null) return value;
    if (value === undefined) return value;

    if (Array.isArray(value)) return value.map((v) => stripUndefinedDeep(v)) as unknown as T;

    if (typeof value === "object") {
        if (
            "_methodName" in (value as Record<string, unknown>) &&
            typeof (value as Record<string, unknown>)._methodName === "string"
        ) {
            return value;
        }

        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            if (v === undefined) continue;
            out[k] = stripUndefinedDeep(v);
        }
        return out as T;
    }

    return value;
}

export function buildSubmissionId(
    spaceId: string | undefined,
    assignmentId: string | undefined,
    currentIdentityId: string,
    editingSubmissionId: string | null
) {
    const canonicalId = `${spaceId}_${assignmentId}_${currentIdentityId}`;
    if (editingSubmissionId === canonicalId) return editingSubmissionId;
    return canonicalId;
}
