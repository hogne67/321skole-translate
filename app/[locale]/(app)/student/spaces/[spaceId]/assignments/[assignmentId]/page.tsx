// app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/page.tsx
"use client";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";
import ArchivedSourceWork, { type ArchivedSourceScope } from "./ArchivedSourceWork";

import { getSubmissionStatus } from "@/lib/submissions/status";
import AnswerTextarea from "@/components/student/AnswerTextarea";
import { isAnswerPasteAllowed } from "@/lib/lessons/answerPaste";
import SpacePupilIdentity from "@/components/SpacePupilIdentity";
import SpaceRoomClosedNotice from "@/components/SpaceRoomClosedNotice";
import { useSpaceRoomState } from "@/lib/useSpaceRoomClosed";
import GrammarTestPlayer from "@/components/assessments/GrammarTestPlayer";
import "@/components/assessments/grammarTests.css";
import { gradeGrammar,parseGrammarTasks } from "@/lib/grammarTests/types";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { deleteField, doc, getDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { onAuthStateChanged, type User } from "firebase/auth";

import { db, auth } from "@/lib/firebase";
import { ensureAnonymousUser } from "@/lib/anonAuth";
import { getStudentSpaceMembership } from "@/lib/studentSpaceMembership";
import { getStudentContentOrigin, getStudentContentReturnHref } from "@/lib/studentContentNavigation";
import { Link } from "@/i18n/navigation";
import { LANGUAGES } from "@/lib/languages";
import { authedPost } from "@/lib/authedPost";
import { SearchableSelect } from "@/components/SearchableSelect";

import ReadingTestPlayer, {
  ReadingLessonTask,
  type ReadingProgress,
} from "@/components/student/ReadingTestPlayer";

import GeometryWorksheetPracticeView from "@/components/generators/math/geometry/GeometryWorksheetPracticeView";
import FractionWorksheetView from "@/components/generators/math/fractions/FractionWorksheetView";
import ArithmeticWorksheetStudentView from "@/components/generators/math/arithmetic/ArithmeticWorksheetStudentView";
import LengthWorksheetView from "@/components/generators/math/length/LengthWorksheetView";
import PercentageWorksheetView from "@/components/generators/math/percentage/PercentageWorksheetView";
import EquationWorksheetView from "@/components/generators/math/equations/EquationWorksheetView";
import { gradePercentageWorksheet } from "@/lib/math/percentage/worksheet";
import { gradeEquationWorksheet } from "@/lib/math/equations/worksheet";
import AlgebraWorksheetView from "@/components/generators/math/algebra/AlgebraWorksheetView";
import PowersWorksheetView from "@/components/generators/math/powers/PowersWorksheetView";
import FactorizationWorksheetView from "@/components/generators/math/factorization/FactorizationWorksheetView";
import PlaceValueWorksheetView from "@/components/generators/math/place-value/PlaceValueWorksheetView";
import WordProblemsWorksheetView from "@/components/generators/math/word-problems/WordProblemsWorksheetView";
import VolumeWorksheetView from "@/components/generators/math/volume/VolumeWorksheetView";
import PythagorasWorksheetView from "@/components/generators/math/pythagoras/PythagorasWorksheetView";
import SequencesWorksheetView from "@/components/generators/math/sequences/SequencesWorksheetView";
import OrderOperationsWorksheetView from "@/components/generators/math/order-operations/OrderOperationsWorksheetView";
import FunctionsWorksheetView from "@/components/generators/math/functions/FunctionsWorksheetView";
import AnglesWorksheetView from "@/components/generators/math/angles/AnglesWorksheetView";
import ProbabilityWorksheetView from "@/components/generators/math/probability/ProbabilityWorksheetView";
import ScaleWorksheetView from "@/components/generators/math/scale/ScaleWorksheetView";
import CoordinatesWorksheetView from "@/components/generators/math/coordinates/CoordinatesWorksheetView";
import { gradeAlgebraWorksheet } from "@/lib/math/algebra/worksheet";
import { gradePowersWorksheet } from "@/lib/math/powers/worksheet";
import { gradeFactorizationWorksheet } from "@/lib/math/factorization/worksheet";
import { gradePlaceValueWorksheet } from "@/lib/math/place-value/worksheet";
import { gradeWordProblemsWorksheet } from "@/lib/math/word-problems/worksheet";
import { gradeVolumeWorksheet } from "@/lib/math/volume/worksheet";
import { gradePythagorasWorksheet } from "@/lib/math/pythagoras/worksheet";
import { gradeSequencesWorksheet } from "@/lib/math/sequences/worksheet";
import { gradeOrderOperationsWorksheet } from "@/lib/math/order-operations/worksheet";
import { gradeFunctionsWorksheet } from "@/lib/math/functions/worksheet";
import { gradeAnglesWorksheet } from "@/lib/math/angles/worksheet";
import { gradeProbabilityWorksheet } from "@/lib/math/probability/worksheet";
import { gradeScaleWorksheet } from "@/lib/math/scale/worksheet";
import { gradeCoordinatesWorksheet } from "@/lib/math/coordinates/worksheet";
import StatisticsWorksheetView from "@/components/generators/math/statistics/StatisticsWorksheetView";
import { gradeStatisticsWorksheet } from "@/lib/math/statistics/worksheet";
import ClockWorksheetView from "@/components/generators/math/clock/ClockWorksheetView";
import { gradeClockWorksheet } from "@/lib/math/clock/worksheet";
import NumberLineWorksheetView from "@/components/generators/math/number-line/NumberLineWorksheetView";
import { gradeNumberLineWorksheet } from "@/lib/math/number-line/worksheet";
import ComparisonWorksheetView from "@/components/generators/math/comparison/ComparisonWorksheetView";
import { gradeComparisonWorksheet } from "@/lib/math/comparison/worksheet";
import { gradeLengthWorksheet } from "@/lib/math/length/worksheet";
import { MathTextSupportProvider, sameMathLanguage } from "@/components/generators/math/MathTextSupport";

import type { GeometryAutoResult } from "@/lib/math/geometry/submissionTypes";
import { gradeGeometryWorksheet } from "@/lib/math/geometry/autoCheck";

import type {
  AnswersMap,
  AssignmentDoc,
  AutoGrade,
  Lesson,
  SourceType,
  SubmissionDoc,
  SubmissionStatus,
  Task,
  TextSize,
  TranslatedSection,
  TranslatedTask,
  TranslatingState,
  TtsLang,
} from "./types";

import {
  assignmentToLesson,
  buildSubmissionId,
  formatSeconds,
  getStableTaskId,
  hasSnapshotContent,
  isFinalSubmissionStatus,
  isPermissionDenied,
  normalizeStatus,
  stripUndefinedDeep,
  toTtsLang,
} from "./helpers";

import { toDateString } from "./statusHelpers";

import {
  computeAutoGrade,
  normalizeBool,
  normalizeMcq,
  readAutoGrade,
} from "./autoGrade";

import { gradeFractionWorksheet } from "./fractionGrade";
import { gradeArithmeticWorksheet } from "./arithmeticGrade";
import { normalizeGeometryAnswersByTaskId } from "./geometrySubmissionHelpers";
import { isMathWorksheet } from "./worksheetTypeGuards";
import { translateOne } from "./translationHelpers";
import { segmentSentences } from "./audioHelpers";
import { getReadingPracticeStage, readingPracticeSpokenText } from "@/lib/a1start/readingPracticeText";
import { showsReadingPracticeWordDivisions } from "@/lib/a1start/readingPractice";
import { splitLessonTextSections, type LessonTextSectionKey } from "./lessonTextSections";

import { SmartImage } from "./AssignmentUiAtoms";
import StudentAssignmentStatusCard from "./StudentAssignmentStatusCard";
import StudentAssignmentAudioBar from "./StudentAssignmentAudioBar";
import AssignmentFooterActions from "./AssignmentFooterActions";
import AssignmentPageHeader from "./AssignmentPageHeader";
import AssignmentPageState from "./AssignmentPageState";
import StandardAssignmentSection from "./StandardAssignmentSection";
import AudioReadingStudentSection, {
  type AudioReadingSubmission,
} from "./AudioReadingStudentSection";
import PodcastWorkshopStudentSection from "./PodcastWorkshopStudentSection";
import {
  createPodcastWorkshopSubmission,
  isPodcastWorkshopType,
  readPodcastWorkshopConfig,
  readPodcastWorkshopSubmission,
  type PodcastWorkshopRoomKey,
  type PodcastWorkshopSubmission,
} from "@/lib/podcastWorkshop";
import {
  readStudentAudioAsset,
  resolveStudentAudioForPlayback,
  uploadStudentAudioAsset,
} from "@/lib/audio/studentAudio";
import { getAssignmentDerivedState } from "./assignmentDerivedState";
import { useAssignmentAudio } from "./useAssignmentAudio";

const LANGUAGE_OPTIONS = LANGUAGES.map((l) => ({
  value: l.code,
  label: l.label,
}));

const PRE_READING_ANSWER_KEY = "__preReadingImageResponse";
const ASSIGNMENT_AUDIO_PLAYBACK_RATE_KEY = "321school.assignmentAudioPlaybackRate";
const ASSIGNMENT_AUDIO_PLAYBACK_RATES = [0.5, 0.65, 0.8, 1] as const;
const DEFAULT_ASSIGNMENT_AUDIO_PLAYBACK_RATE = 0.8;
const STUDENT_ASSIGNMENT_TEXT_SIZE_KEY = "321school.assignmentStudentTextSize";
const STUDENT_TEXT_SIZE_OPTIONS: TextSize[] = ["normal", "large", "xlarge"];

/* =========================
   Helpers
========================= */

function readSavedAssignmentPlaybackRate(): number {
  if (typeof window === "undefined") return DEFAULT_ASSIGNMENT_AUDIO_PLAYBACK_RATE;
  const saved = Number(window.localStorage.getItem(ASSIGNMENT_AUDIO_PLAYBACK_RATE_KEY));
  return ASSIGNMENT_AUDIO_PLAYBACK_RATES.includes(
    saved as (typeof ASSIGNMENT_AUDIO_PLAYBACK_RATES)[number]
  )
    ? saved
    : DEFAULT_ASSIGNMENT_AUDIO_PLAYBACK_RATE;
}

function readSavedAssignmentTextSize(): TextSize | null {
  if (typeof window === "undefined") return null;
  const saved = window.localStorage.getItem(STUDENT_ASSIGNMENT_TEXT_SIZE_KEY);
  return saved === "normal" || saved === "large" || saved === "xlarge" ? saved : null;
}

function isLowReadingLevel(level?: string): boolean {
  const normalized = String(level ?? "").trim().toLowerCase();
  return normalized === "a1" || normalized === "a1 start" || normalized === "a1-start";
}

function defaultAssignmentStudentTextSize(lessonTextSize: unknown, level?: string): TextSize {
  const normalized = normalizeTextSize(lessonTextSize);
  if (normalized !== "normal") return normalized;
  return isLowReadingLevel(level) ? "large" : "normal";
}

type ReadingTestTimerResult = {
  timeLimitSeconds: number | null;
  timeSpentSeconds: number | null;
  secondsLeftAtSubmit: number | null;
  timedOut: boolean;
  submittedManually: boolean;
};

function readReadingTimerResult(sd: unknown): ReadingTestTimerResult | null {
  if (!sd || typeof sd !== "object") return null;

  const d = sd as Record<string, unknown>;

  const timeLimitSeconds =
    typeof d.readingTestTimeLimitSeconds === "number"
      ? d.readingTestTimeLimitSeconds
      : null;

  const timeSpentSeconds =
    typeof d.readingTestTimeSpentSeconds === "number"
      ? d.readingTestTimeSpentSeconds
      : null;

  const secondsLeftAtSubmit =
    typeof d.readingTestSecondsLeftAtSubmit === "number"
      ? d.readingTestSecondsLeftAtSubmit
      : null;

  const timedOut = d.readingTestTimedOut === true;
  const submittedManually = d.readingTestSubmittedManually === true;

  if (
    timeLimitSeconds == null &&
    timeSpentSeconds == null &&
    secondsLeftAtSubmit == null &&
    !timedOut &&
    !submittedManually
  ) {
    return null;
  }

  return {
    timeLimitSeconds,
    timeSpentSeconds,
    secondsLeftAtSubmit,
    timedOut,
    submittedManually,
  };
}

function isAudioReadingType(value: unknown): boolean {
  return String(value ?? "").trim().toLowerCase() === "audio_reading";
}

function readAudioReadingSubmission(value: unknown): AudioReadingSubmission | null {
  return readStudentAudioAsset(value, "audio_reading");
}

async function resolvePodcastAudioForPlayback(
  submission: PodcastWorkshopSubmission
): Promise<PodcastWorkshopSubmission> {
  const entries = await Promise.all(
    Object.entries(submission.productionSegments).map(async ([segmentId, segment]) => {
      const voice = await resolveStudentAudioForPlayback(segment.voice).catch(() => segment.voice);
      return [segmentId, { ...segment, voice }] as const;
    })
  );

  return {
    ...submission,
    productionSegments: Object.fromEntries(entries),
  };
}

async function uploadPodcastAudio({
  spaceId,
  assignmentId,
  submissionId,
  studentIdentityId,
  submission,
}: {
  spaceId: string;
  assignmentId: string;
  submissionId: string;
  studentIdentityId: string;
  submission: PodcastWorkshopSubmission;
}): Promise<PodcastWorkshopSubmission> {
  const entries = await Promise.all(
    Object.entries(submission.productionSegments).map(async ([segmentId, segment]) => {
      if (!segment.voice) return [segmentId, segment] as const;
      const voice = await uploadStudentAudioAsset({
        spaceId,
        assignmentId,
        submissionId,
        uid: studentIdentityId,
        activityType: "podcast",
        assetId: segmentId,
        asset: segment.voice,
      });
      return [segmentId, { ...segment, voice }] as const;
    })
  );

  return {
    ...submission,
    productionSegments: Object.fromEntries(entries),
  };
}

async function resolveUserForStudentPage(opts?: { allowAnonymous?: boolean }): Promise<User> {
  if (auth.currentUser) return auth.currentUser;

  const existingUser = await new Promise<User | null>((resolve) => {
    let done = false;
    let unsub: (() => void) | null = null;

    const finish = (u: User | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (unsub) unsub();
      resolve(u);
    };

    unsub = onAuthStateChanged(
      auth,
      (u) => finish(u ?? null),
      () => finish(null)
    );

    const timer = window.setTimeout(() => {
      finish(auth.currentUser ?? null);
    }, opts?.allowAnonymous === false ? 5000 : 1500);
  });

  if (existingUser) return existingUser;

  if (opts?.allowAnonymous === false) {
    throw new Error("Du må være logget inn for å forhåndsvise elevoppgaven.");
  }

  return await ensureAnonymousUser();
}

async function saveSubmissionDocuments(
  spaceId: string,
  assignmentId: string,
  submissionId: string,
  payload: Record<string, unknown>,
  isFirstWrite: boolean
) {
  await authedPost<{ ok: boolean; submissionId: string }>(
    `/api/student/spaces/${encodeURIComponent(spaceId)}/lessons/${encodeURIComponent(assignmentId)}/submission`,
    {
      submissionId,
      payload: toApiSubmissionPayload(payload),
      isFirstWrite,
    }
  );
}

function toApiSubmissionPayload(value: unknown): unknown {
  if (value === null) return null;
  if (value === undefined) return undefined;
  if (Array.isArray(value)) {
    return value
      .map((item) => toApiSubmissionPayload(item))
      .filter((item) => item !== undefined);
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj._methodName === "string") return undefined;

    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(obj)) {
      const next = toApiSubmissionPayload(item);
      if (next !== undefined) out[key] = next;
    }
    return out;
  }

  return value;
}

/* =========================
   Page
========================= */

export default function StudentAssignmentPage() {
  const t = useTranslations("studentAssignment");
  const tContent = useTranslations("content.student");
  const locale = useLocale();
  const router = useRouter();
  const tString = t as unknown as (
    key: string,
    values?: Record<string, unknown>
  ) => string;

  const tGeometry = useTranslations("mathGeometry");
  const tGeometryAny = tGeometry as unknown as (
    key: string,
    values?: Record<string, unknown>
  ) => string;

  const params = useParams<{ spaceId: string; assignmentId: string }>();
  const spaceId = params?.spaceId;
  const assignmentId = params?.assignmentId;

  const sp = useSearchParams();
  const sid = useMemo(() => (sp.get("sid") ?? "").trim(), [sp]);
  const isTeacherPreview = sp.get("preview") === "teacher";
  const from = isTeacherPreview ? null : getStudentContentOrigin(sp);
  const returnHref = getStudentContentReturnHref(from, spaceId);

  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [assignment, setAssignment] = useState<AssignmentDoc | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [uid, setUid] = useState<string | null>(null);
  const { closed: roomClosed, archived: roomArchived } = useSpaceRoomState(spaceId, uid);
  const [sourceUnavailable, setSourceUnavailable] = useState<ArchivedSourceScope | null>(null);
  const [isAnon, setIsAnon] = useState(true);
  const [participantId, setParticipantId] = useState<string | null>(null);

  const [answers, setAnswers] = useState<AnswersMap>({});
  const answersRef = useRef<AnswersMap>({});
  const [audioReadingSubmission, setAudioReadingSubmission] =
    useState<AudioReadingSubmission | null>(null);
  const [podcastWorkshopSubmission, setPodcastWorkshopSubmission] =
    useState<PodcastWorkshopSubmission>(() => createPodcastWorkshopSubmission(null));
  const [podcastWorkshopActiveRoom, setPodcastWorkshopActiveRoom] =
    useState<PodcastWorkshopRoomKey>("ideas");
  const [draftSaving, setDraftSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [submitted, setSubmitted] = useState(false);
  const [sequencesFeedbackRequest, setSequencesFeedbackRequest] = useState(0);
  useEffect(() => setSequencesFeedbackRequest(0), [assignmentId]);
  const [orderOperationsFeedbackRequest, setOrderOperationsFeedbackRequest] = useState(0);
  const [functionsFeedbackRequest, setFunctionsFeedbackRequest] = useState(0);
  const [anglesFeedbackRequest, setAnglesFeedbackRequest] = useState(0);
  const [probabilityFeedbackRequest, setProbabilityFeedbackRequest] = useState(0);
  const [scaleFeedbackRequest, setScaleFeedbackRequest] = useState(0);
  useEffect(() => setOrderOperationsFeedbackRequest(0), [assignmentId]);
  useEffect(() => setFunctionsFeedbackRequest(0), [assignmentId]);
  useEffect(() => setAnglesFeedbackRequest(0), [assignmentId]);
  useEffect(() => setProbabilityFeedbackRequest(0), [assignmentId]);
  useEffect(() => setScaleFeedbackRequest(0), [assignmentId]);
  const [pythagorasFeedbackRequest, setPythagorasFeedbackRequest] = useState(0);
  useEffect(() => setPythagorasFeedbackRequest(0), [assignmentId]);
  const [volumeFeedbackRequest, setVolumeFeedbackRequest] = useState(0);
  useEffect(() => setVolumeFeedbackRequest(0), [assignmentId]);
  const [algebraFeedbackRequest, setAlgebraFeedbackRequest] = useState(0);
  useEffect(() => setAlgebraFeedbackRequest(0), [assignmentId]);
  const [powersFeedbackRequest, setPowersFeedbackRequest] = useState(0);
  useEffect(() => setPowersFeedbackRequest(0), [assignmentId]);
  const [factorizationFeedbackRequest, setFactorizationFeedbackRequest] = useState(0);
  useEffect(() => setFactorizationFeedbackRequest(0), [assignmentId]);
  const [placeValueFeedbackRequest, setPlaceValueFeedbackRequest] = useState(0);
  useEffect(() => setPlaceValueFeedbackRequest(0), [assignmentId]);
  const [wordProblemsFeedbackRequest, setWordProblemsFeedbackRequest] = useState(0);
  useEffect(() => setWordProblemsFeedbackRequest(0), [assignmentId]);
  const [coordinatesFeedbackRequest, setCoordinatesFeedbackRequest] = useState(0);
  useEffect(() => setCoordinatesFeedbackRequest(0), [assignmentId]);
  const [statisticsFeedbackRequest, setStatisticsFeedbackRequest] = useState(0);
  useEffect(() => setStatisticsFeedbackRequest(0), [assignmentId]);
  const [clockFeedbackRequest, setClockFeedbackRequest] = useState(0);
  useEffect(() => setClockFeedbackRequest(0), [assignmentId]);
  const [numberLineFeedbackRequest, setNumberLineFeedbackRequest] = useState(0);
  useEffect(() => setNumberLineFeedbackRequest(0), [assignmentId]);
  const [equationFeedbackRequest, setEquationFeedbackRequest] = useState(0);
  useEffect(() => setEquationFeedbackRequest(0), [assignmentId]);
  const [percentageFeedbackRequest, setPercentageFeedbackRequest] = useState(0);
  useEffect(() => setPercentageFeedbackRequest(0), [assignmentId]);
  const [comparisonFeedbackRequest, setComparisonFeedbackRequest] = useState(0);
  useEffect(() => setComparisonFeedbackRequest(0), [assignmentId]);
  const [measurementFeedbackRequest, setMeasurementFeedbackRequest] = useState(0);
  useEffect(() => setMeasurementFeedbackRequest(0), [assignmentId]);
  const [fractionFeedbackRequest, setFractionFeedbackRequest] = useState(0);
  useEffect(() => setFractionFeedbackRequest(0), [assignmentId]);
  const [geometryFeedbackRequest, setGeometryFeedbackRequest] = useState(0);
  useEffect(() => setGeometryFeedbackRequest(0), [assignmentId]);
  const [arithmeticFeedbackRequest, setArithmeticFeedbackRequest] = useState(0);
  useEffect(() => setArithmeticFeedbackRequest(0), [assignmentId]);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const [liveStatus, setLiveStatus] = useState<SubmissionStatus | null>(null);
  const [liveTeacherText, setLiveTeacherText] = useState<string | null>(null);
  const [liveTeacherUpdatedAt, setLiveTeacherUpdatedAt] = useState<string | null>(null);
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string | null>(null);
  const [liveAuto, setLiveAuto] = useState<AutoGrade | null>(null);
  const [liveGeometryAuto, setLiveGeometryAuto] = useState<GeometryAutoResult | null>(null);
  const [liveReadingTimerResult, setLiveReadingTimerResult] =
    useState<ReadingTestTimerResult | null>(null);

  const [targetLang, setTargetLang] = useState("nb");
  const translationEpoch = useRef(0);
  const [translatedText, setTranslatedText] = useState<string | null>(null);

  const [teacherTranslation, setTeacherTranslation] = useState<{ text: string; language: string; source: string } | null>(null);
  const translatedTeacherText = teacherTranslation?.language === targetLang && teacherTranslation.source === liveTeacherText?.trim() ? teacherTranslation.text : null;
  const [teacherFeedbackTranslating, setTeacherFeedbackTranslating] = useState(false);
  const [teacherFeedbackTtsBusy, setTeacherFeedbackTtsBusy] = useState<
    null | "teacherFeedback" | "teacherFeedbackTranslation"
  >(null);

  const [translatedTasks, setTranslatedTasks] = useState<TranslatedTask[] | null>(null);
  const [translatedSections, setTranslatedSections] = useState<TranslatedSection[] | null>(null);
  const [translating, setTranslating] = useState<TranslatingState>(null);
  const [translateErr, setTranslateErr] = useState<string | null>(null);
  const [showTextTranslation, setShowTextTranslation] = useState(true);
  const [showTaskTranslations, setShowTaskTranslations] = useState(true);
  const [taskTranslationOpen, setTaskTranslationOpen] = useState<Record<string, boolean>>({});
  const [activeTextSectionKey, setActiveTextSectionKey] = useState<LessonTextSectionKey | null>(null);

  const [playbackRate, setPlaybackRate] = useState(readSavedAssignmentPlaybackRate);
  const [studentTextSize, setStudentTextSize] = useState<TextSize | null>(
    readSavedAssignmentTextSize
  );
  const [isMobileView, setIsMobileView] = useState(false);

  const [readingTestStarted, setReadingTestStarted] = useState(false);
  const [readingTestFinished, setReadingTestFinished] = useState(false);
  const [readingTestSecondsLeft, setReadingTestSecondsLeft] = useState<number | null>(null);

  const {
    tasksOriginal,
    isReadingTest,
    geometryWorksheet,
    fractionWorksheet,
    arithmeticWorksheet,
    lengthWorksheet,
    isLengthAssignment,
    equationWorksheet,
    percentageWorksheet,
    isEquationAssignment,
    isPercentageAssignment,
    algebraWorksheet,
    powersWorksheet,
    factorizationWorksheet,
    placeValueWorksheet,
    wordProblemsWorksheet,
    volumeWorksheet,
    pythagorasWorksheet,
    sequencesWorksheet,
    orderOperationsWorksheet,
    functionsWorksheet,

    anglesWorksheet,
    probabilityWorksheet,
    scaleWorksheet,
    coordinatesWorksheet,
    statisticsWorksheet,
    clockWorksheet,
    numberLineWorksheet,
    isAlgebraAssignment,
    isPowersAssignment,
    isFactorizationAssignment,
    isPlaceValueAssignment,
    isWordProblemsAssignment,
    isVolumeAssignment,
    isPythagorasAssignment,
    isSequencesAssignment,
    isOrderOperationsAssignment,
    isFunctionsAssignment,
    isAnglesAssignment,
    isProbabilityAssignment,
    isScaleAssignment,
    isCoordinatesAssignment,
    isStatisticsAssignment,
    isClockAssignment,
    isNumberLineAssignment,
    comparisonWorksheet,
    isComparisonAssignment,
    isGeometryAssignment,
    isFractionAssignment,
    isArithmeticAssignment,
  } = getAssignmentDerivedState(lesson, assignment);
  const isGrammarTest = (assignment?.lessonType ?? lesson?.lessonType) === "grammar_test";
  const grammarTasks = useMemo(() => isGrammarTest ? parseGrammarTasks(assignment?.tasks ?? lesson?.tasks) : null,[isGrammarTest,assignment?.tasks,lesson?.tasks]);

  const tMap = useMemo(() => {
    const m = new Map<string, TranslatedTask>();
    (translatedTasks ?? []).forEach((x) => m.set(x.stableId, x));
    return m;
  }, [translatedTasks]);

  const sourceTextSafe = useMemo(
    () => String(lesson?.sourceText ?? lesson?.text ?? ""),
    [lesson?.sourceText, lesson?.text]
  );

  const isImageWriting = useMemo(
    () => String(lesson?.lessonType ?? assignment?.lessonType ?? "").trim().toLowerCase() === "image_writing",
    [lesson?.lessonType, assignment?.lessonType]
  );

  const isAudioReading = useMemo(
    () =>
      isAudioReadingType(lesson?.lessonType) ||
      isAudioReadingType(lesson?.taskType) ||
      isAudioReadingType(lesson?.contentType) ||
      isAudioReadingType(assignment?.lessonType) ||
      isAudioReadingType(assignment?.taskType) ||
      isAudioReadingType(assignment?.contentType),
    [
      assignment?.contentType,
      assignment?.lessonType,
      assignment?.taskType,
      lesson?.contentType,
      lesson?.lessonType,
      lesson?.taskType,
    ]
  );

  const audioReadingEnabled = useMemo(
    () =>
      isAudioReading ||
      assignment?.audioReadingEnabled === true ||
      lesson?.audioReadingEnabled === true,
    [
      assignment?.audioReadingEnabled,
      isAudioReading,
      lesson?.audioReadingEnabled,
    ]
  );

  const audioReadingRequired = useMemo(
    () =>
      isAudioReading ||
      (
        audioReadingEnabled &&
        (
          assignment?.audioReadingRequired === true ||
          lesson?.audioReadingRequired === true
        )
      ),
    [
      assignment?.audioReadingRequired,
      audioReadingEnabled,
      isAudioReading,
      lesson?.audioReadingRequired,
    ]
  );

  const isPodcastWorkshop = useMemo(
    () =>
      isPodcastWorkshopType(lesson?.lessonType) ||
      isPodcastWorkshopType(lesson?.taskType) ||
      isPodcastWorkshopType(lesson?.contentType) ||
      isPodcastWorkshopType(assignment?.lessonType) ||
      isPodcastWorkshopType(assignment?.taskType) ||
      isPodcastWorkshopType(assignment?.contentType),
    [
      assignment?.contentType,
      assignment?.lessonType,
      assignment?.taskType,
      lesson?.contentType,
      lesson?.lessonType,
      lesson?.taskType,
    ]
  );

  const podcastWorkshopConfig = useMemo(
    () =>
      readPodcastWorkshopConfig(
        lesson?.podcastWorkshopConfig ?? assignment?.podcastWorkshopConfig,
        String(lesson?.sourceText ?? lesson?.text ?? assignment?.sourceText ?? assignment?.text ?? "")
      ),
    [
      assignment?.podcastWorkshopConfig,
      assignment?.sourceText,
      assignment?.text,
      lesson?.podcastWorkshopConfig,
      lesson?.sourceText,
      lesson?.text,
    ]
  );

  useEffect(() => {
    if (loading) return;
    if (!isPodcastWorkshop) return;
    if (!spaceId || !assignmentId) return;
    const search = isTeacherPreview ? "?preview=teacher" : from ? `?from=${from}` : "";
    router.replace(`/${locale}/student/spaces/${spaceId}/podcast/${assignmentId}${search}`);
  }, [assignmentId, from, isPodcastWorkshop, isTeacherPreview, loading, locale, router, spaceId]);

  const displayedSourceTextSafe = isImageWriting || isReadingTest || isGrammarTest || isPodcastWorkshop ? "" : sourceTextSafe;
  const readingPracticeStage = getReadingPracticeStage(lesson?.textType, lesson?.language);
  const showWordDivisions = showsReadingPracticeWordDivisions(readingPracticeStage);
  const spokenSourceText = useMemo(
    () => showWordDivisions ? readingPracticeSpokenText(displayedSourceTextSafe) : displayedSourceTextSafe,
    [displayedSourceTextSafe, showWordDivisions],
  );
  const baseStudentTextSize = defaultAssignmentStudentTextSize(
    lesson?.textSize ?? assignment?.textSize,
    lesson?.level ?? assignment?.level
  );
  const effectiveStudentTextSize = studentTextSize ?? baseStudentTextSize;

  const lessonTextSections = useMemo(
    () =>
      splitLessonTextSections(displayedSourceTextSafe, lesson?.language || assignment?.language, {
        word: lesson?.highFrequencyWord || assignment?.highFrequencyWord,
        readingSentences:
          lesson?.highFrequencyReadingSentences || assignment?.highFrequencyReadingSentences,
        explanation: lesson?.highFrequencyExplanation || assignment?.highFrequencyExplanation,
      }),
    [
      assignment?.highFrequencyExplanation,
      assignment?.highFrequencyReadingSentences,
      assignment?.highFrequencyWord,
      assignment?.language,
      displayedSourceTextSafe,
      lesson?.highFrequencyExplanation,
      lesson?.highFrequencyReadingSentences,
      lesson?.highFrequencyWord,
      lesson?.language,
    ]
  );

  const translatedSectionMap = useMemo(() => {
    const map = new Map<string, string>();
    (translatedSections ?? []).forEach((section) => map.set(section.key, section.translatedText));
    return map;
  }, [translatedSections]);

  const activeSectionOriginalSegs = useMemo(() => {
    if (!activeTextSectionKey) return null;
    const section = lessonTextSections.find((item) => item.key === activeTextSectionKey);
    return section ? segmentSentences(section.text).segs : null;
  }, [activeTextSectionKey, lessonTextSections]);

  const imageUrl = useMemo(() => {
    const u = String(lesson?.coverImageUrl ?? "").trim();
    return u || null;
  }, [lesson?.coverImageUrl]);

  const showPreReadingPrompt =
    !!imageUrl &&
    !isImageWriting &&
    !isReadingTest &&
    !isGeometryAssignment &&
    !isFractionAssignment &&
    displayedSourceTextSafe.trim().length > 0;

  const preReadingAnswer = String(answers[PRE_READING_ANSWER_KEY] ?? "");

  const textFollow = useMemo(() => {
    const original = segmentSentences(displayedSourceTextSafe || "");
    const translation = segmentSentences(translatedText || "");
    return { original, translation };
  }, [displayedSourceTextSafe, translatedText]);

  const originalSegs = textFollow.original.segs;
  const translationSegs = textFollow.translation.segs;

  const originalLangForTTS: TtsLang = toTtsLang(lesson?.language || assignment?.language || "no");
  const translationLangForTTS: TtsLang = toTtsLang(targetLang);

  const {
    audioRef,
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
  } = useAssignmentAudio({
    spaceId,
    assignmentId,
    playbackRate,
    originalSegs: activeSectionOriginalSegs ?? originalSegs,
    translationSegs,
    t: tString,
  });

  const setTtsBusyRef = useRef(setTtsBusy);
  const setTtsErrRef = useRef(setTtsErr);
  const stopAudioRef = useRef(stopAudio);

  useEffect(() => {
    setTtsBusyRef.current = setTtsBusy;
    setTtsErrRef.current = setTtsErr;
    stopAudioRef.current = stopAudio;
  }, [setTtsBusy, setTtsErr, stopAudio]);

  const readingTestTotalSeconds = useMemo(() => {
    const cfg = lesson?.readingTestConfig;
    if (!cfg?.timerEnabled) return null;

    const raw =
      typeof cfg.timerSeconds === "number" && Number.isFinite(cfg.timerSeconds)
        ? Math.floor(cfg.timerSeconds)
        : 300;

    return Math.max(10, raw);
  }, [lesson?.readingTestConfig]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    const update = () => setIsMobileView(window.innerWidth < 720);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ASSIGNMENT_AUDIO_PLAYBACK_RATE_KEY, String(playbackRate));
    }
  }, [audioRef, playbackRate]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (studentTextSize) {
      window.localStorage.setItem(STUDENT_ASSIGNMENT_TEXT_SIZE_KEY, studentTextSize);
    } else {
      window.localStorage.removeItem(STUDENT_ASSIGNMENT_TEXT_SIZE_KEY);
    }
  }, [studentTextSize]);

  function setAnswer(taskId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [taskId]: value }));
  }

  function toggleTaskTranslation(stableId: string) {
    setTaskTranslationOpen((prev) => {
      const current = prev[stableId];
      return { ...prev, [stableId]: current === undefined ? false : !current };
    });
  }

  function isTaskTranslationVisible(stableId: string) {
    const v = taskTranslationOpen[stableId];
    if (v === undefined) return showTaskTranslations;
    return v;
  }

  const isLockedByTeacher = useCallback((): boolean => {
    const s = normalizeStatus(liveStatus ?? "submitted");
    return s === "reviewed" || s === "approved";
  }, [liveStatus]);

  function syncReadingProgress(progress: ReadingProgress) {
    setReadingTestStarted(progress.hasStarted);
    setReadingTestSecondsLeft(progress.secondsLeft);
  }

  function changeTargetLanguage(language: string) {
    translationEpoch.current += 1;
    setTargetLang(language);
    setTranslatedText(null);
    setTranslatedTasks(null);
    setTranslatedSections(null);
    setTeacherTranslation(null);
    setTranslateErr(null);
    setTranslating(null);
    setTeacherFeedbackTranslating(false);
    stopAudio();
  }

  async function onTranslateText() {
    const epoch = translationEpoch.current;
    const base = spokenSourceText;
    if (!base.trim()) return;

    setTranslateErr(null);
    setTranslating("text");

    try {
      const out = await translateOne(base, targetLang);
      if (epoch !== translationEpoch.current) return;
      setTranslatedText(out);
      setShowTextTranslation(true);
    } catch (e: unknown) {
      if (epoch !== translationEpoch.current) return;
      const m = (e as { message?: unknown })?.message;
      setTranslateErr(typeof m === "string" ? m : t("translate.failed"));
      setTranslatedText(null);
    } finally {
      if (epoch === translationEpoch.current) setTranslating(null);
    }
  }

  async function onTranslateSection(key: string, text: string) {
    const epoch = translationEpoch.current;
    const base = text.trim();
    if (!base) return;

    setTranslateErr(null);
    setTranslating(`section:${key}`);

    try {
      const out = await translateOne(base, targetLang);
      if (epoch !== translationEpoch.current) return;
      setTranslatedSections((current) => {
        const rest = (current ?? []).filter((section) => section.key !== key);
        return [...rest, { key, translatedText: out }];
      });
    } catch (e: unknown) {
      if (epoch !== translationEpoch.current) return;
      const m = (e as { message?: unknown })?.message;
      setTranslateErr(typeof m === "string" ? m : t("translate.failed"));
    } finally {
      if (epoch === translationEpoch.current) setTranslating(null);
    }
  }

  async function onTranslateTeacherFeedback() {
    const epoch = translationEpoch.current;
    const base = String(liveTeacherText ?? "").trim();
    if (!base) return;

    setTeacherFeedbackTranslating(true);
    setTranslateErr(null);

    try {
      const out = await translateOne(base, targetLang);
      if (epoch !== translationEpoch.current) return;
      setTeacherTranslation({ text: out, language: targetLang, source: base });
    } catch (e: unknown) {
      if (epoch !== translationEpoch.current) return;
      const m = (e as { message?: unknown })?.message;
      setTranslateErr(typeof m === "string" ? m : t("translate.failed"));
      setTeacherTranslation(null);
    } finally {
      if (epoch === translationEpoch.current) setTeacherFeedbackTranslating(false);
    }
  }

  async function onPlayTeacherFeedback() {
    const text = String(liveTeacherText ?? "").trim();
    if (!text) return;

    setTeacherFeedbackTtsBusy("teacherFeedback");

    try {
      await playTTS(text, originalLangForTTS, "original", { purpose: "teacher_feedback" });
    } finally {
      setTeacherFeedbackTtsBusy(null);
    }
  }

  async function onPlayTeacherFeedbackTranslation() {
    const text = String(translatedTeacherText ?? "").trim();
    if (!text) return;

    setTeacherFeedbackTtsBusy("teacherFeedbackTranslation");

    try {
      await playTTS(text, toTtsLang(targetLang), "translation", { purpose: "teacher_feedback" });
    } finally {
      setTeacherFeedbackTtsBusy(null);
    }
  }

  async function onPlayPreReadingPrompt() {
    const prompt = `${tString("preReading.title")}. ${tString("preReading.prompt")}`;
    await playTTS(prompt, originalLangForTTS, "original");
  }

  async function onTranslateTask(tt: Task, idx: number) {
    const epoch = translationEpoch.current;
    const stableId = getStableTaskId(tt, idx);
    const promptOrig = typeof tt?.prompt === "string" ? tt.prompt : "";
    const optionsOrig = Array.isArray(tt?.options) ? tt.options : [];
    if (!promptOrig.trim() && optionsOrig.length === 0) return;

    setTranslateErr(null);
    setTranslating(`task:${stableId}`);

    try {
      let translatedPrompt = "";
      if (promptOrig.trim()) {
        translatedPrompt = await translateOne(promptOrig, targetLang);
      }

      let translatedOptions: string[] = [];
      if (optionsOrig.length > 0) {
        translatedOptions = await Promise.all(
          optionsOrig.map(async (option) => {
            try {
              return await translateOne(String(option), targetLang);
            } catch (e: unknown) {
              if (epoch !== translationEpoch.current) return "";
              const m = (e as { message?: unknown })?.message;
              setTranslateErr((prev) => prev ?? (typeof m === "string" ? m : t("translate.failed")));
              return "";
            }
          })
        );
      }

      if (epoch !== translationEpoch.current) return;
      setTranslatedTasks((current) => {
        const rest = (current ?? []).filter((item) => item.stableId !== stableId);
        return [
          ...rest,
          {
            stableId,
            translatedPrompt: translatedPrompt || undefined,
            translatedOptions: translatedOptions.length > 0 ? translatedOptions : undefined,
          },
        ];
      });
      setShowTaskTranslations(true);
      setTaskTranslationOpen((current) => ({ ...current, [stableId]: true }));
    } catch (e: unknown) {
      if (epoch !== translationEpoch.current) return;
      const m = (e as { message?: unknown })?.message;
      setTranslateErr(typeof m === "string" ? m : t("translate.failed"));
    } finally {
      if (epoch === translationEpoch.current) setTranslating(null);
    }
  }

  function getMcqSelectedIndex(stableId: string, options: unknown[]): number | null {
    const a = answers[stableId];

    if (typeof a === "number" && Number.isFinite(a)) {
      const idx = Math.floor(a);
      return idx >= 0 && idx < options.length ? idx : null;
    }

    const s = normalizeMcq(a);
    if (!s) return null;

    const idx = options.findIndex((o) => normalizeMcq(o) === s);
    return idx >= 0 ? idx : null;
  }

  function isTrueSelected(stableId: string, v: boolean): boolean {
    const b = normalizeBool(answers[stableId]);
    return b === v;
  }

  useEffect(() => {
    let alive = true;

    const run = async () => {
      setLoading(true);
      setErr(null);
      setSourceUnavailable(null);

      try {
        if (!spaceId || !assignmentId) {
          setErr(t("errors.missingParams"));
          return;
        }

        const user = await resolveUserForStudentPage({ allowAnonymous: !isTeacherPreview });
        if (!alive) return;

        setUid(user.uid);
        setIsAnon(!!user.isAnonymous);

        const membership = await getStudentSpaceMembership(db, spaceId, user.uid);
        if (!membership.isMember) {
          if (!isTeacherPreview) throw new Error(t("errors.notMember"));

          const spaceSnap = await getDoc(doc(db, "spaces", spaceId));
          const spaceData = spaceSnap.exists() ? (spaceSnap.data() as { ownerId?: unknown }) : {};
          if (getSpaceOwnerUid(spaceData) !== user.uid) throw new Error(t("errors.notMember"));
        }
        const currentParticipantId = membership.participantId || user.uid;
        setParticipantId(currentParticipantId);

        const aSnap = await getDoc(doc(db, "spaces", spaceId, "lessons", assignmentId));
        if (!alive) return;

        if (!aSnap.exists()) {
          setErr(t("errors.assignmentNotFoundInSpace"));
          setLesson(null);
          setAssignment(null);
          return;
        }

        const aDoc = (aSnap.data() as AssignmentDoc) ?? {};
        setAssignment(aDoc);

        let resolvedLesson: Lesson | null = null;

        if (hasSnapshotContent(aDoc)) {
          resolvedLesson = assignmentToLesson(aDoc);
          const sourceId = String(aDoc.sourceId ?? "").trim();
          const needsSourceMetadata =
            sourceId &&
            (!resolvedLesson.highFrequencyReadingSentences?.trim() ||
              !resolvedLesson.highFrequencyExplanation?.trim() ||
              (resolvedLesson.level === "A1_START" && !resolvedLesson.textType));

          if (needsSourceMetadata) {
            const srcType = (aDoc.sourceType ?? "library") as SourceType;
            let sourceLesson: Lesson | null = null;

            try {
              const lSnap =
                srcType === "library"
                  ? await getDoc(doc(db, "published_lessons", sourceId))
                  : await getDoc(doc(db, "lessons", sourceId));

              if (!alive) return;

              if (lSnap.exists()) {
                sourceLesson = lSnap.data() as Lesson;
              }
            } catch {
              sourceLesson = null;
            }

            if (!alive) return;

            if (sourceLesson) {
              resolvedLesson = {
                ...resolvedLesson,
                textType: resolvedLesson.textType ?? sourceLesson.textType ?? sourceLesson.texttype,
                highFrequencyWord: resolvedLesson.highFrequencyWord ?? sourceLesson.highFrequencyWord,
                highFrequencyReadingSentences:
                  resolvedLesson.highFrequencyReadingSentences ?? sourceLesson.highFrequencyReadingSentences,
                highFrequencyExplanation:
                  resolvedLesson.highFrequencyExplanation ?? sourceLesson.highFrequencyExplanation,
              };
            }
          }
        } else {
          const srcType = (aDoc.sourceType ?? "library") as SourceType;
          const srcId = String(aDoc.sourceId ?? "").trim();

          const reportUnavailable = (message: string) => {
            if (!alive) return;
            setSourceUnavailable({
              spaceId, assignmentId, uid: user.uid, participantId: currentParticipantId,
              title: aDoc.title ?? t("fallback.title"),
            });
            setErr(message);
            setLesson(null);
          };
          if (!srcId) {
            reportUnavailable(t("errors.missingSourceId"));
            return;
          }

          const lSnap = await getDoc(doc(db, srcType === "library" ? "published_lessons" : "lessons", srcId)).catch((error: unknown) => {
            if (!isPermissionDenied(error)) throw error;
            return null;
          });
          if (!alive) return;
          if (!lSnap) {
            reportUnavailable(t("errors.permissionDenied"));
            return;
          }

          if (!lSnap.exists()) {
            reportUnavailable(t("errors.sourceLessonMissing"));
            return;
          }

          const d = lSnap.data() as Lesson;

          if (srcType === "library") {
            const isInactive = d?.isActive === false;
            const isArchived = typeof d?.status === "string" && d.status.toLowerCase() === "archived";
            if (isInactive || isArchived) {
              reportUnavailable(t("errors.unpublished"));
              return;
            }
          }

          resolvedLesson = {
            title: aDoc.title ?? d.title,
            level: aDoc.level ?? d.level,
            topic: aDoc.topic ?? d.topic,
            language: aDoc.language ?? d.language,
            sourceText: d.sourceText,
            text: d.text,
            textType: aDoc.textType ?? aDoc.texttype ?? d.textType ?? d.texttype,
            highFrequencyWord: aDoc.highFrequencyWord ?? d.highFrequencyWord,
            highFrequencyReadingSentences:
              aDoc.highFrequencyReadingSentences ?? d.highFrequencyReadingSentences,
            highFrequencyExplanation: aDoc.highFrequencyExplanation ?? d.highFrequencyExplanation,
            tasks: d.tasks,
            coverImageUrl: aDoc.coverImageUrl ?? d.coverImageUrl,
            learningPosterAttachments: aDoc.learningPosterAttachments ?? d.learningPosterAttachments,
            status: d.status,
            isActive: d.isActive,
            lessonType: aDoc.lessonType ?? d.lessonType,
            taskType: aDoc.taskType ?? d.taskType,
            readingTestConfig: aDoc.readingTestConfig ?? d.readingTestConfig ?? null,
            textSize: normalizeTextSize(aDoc.textSize ?? d.textSize),
            allowAnswerPaste: aDoc.allowAnswerPaste ?? d.allowAnswerPaste,
            mathWorksheet: aDoc.mathWorksheet ?? d.mathWorksheet ?? null,
            fractionWorksheet: aDoc.fractionWorksheet ?? d.fractionWorksheet ?? null,
            arithmeticWorksheet: aDoc.arithmeticWorksheet ?? d.arithmeticWorksheet ?? null,
            lengthWorksheet: aDoc.lengthWorksheet ?? d.lengthWorksheet ?? null,
            measurementWorksheet: aDoc.measurementWorksheet ?? d.measurementWorksheet ?? null,
            mathType: aDoc.mathType ?? d.mathType,
            contentType: aDoc.contentType ?? d.contentType,
            audioReadingEnabled: aDoc.audioReadingEnabled ?? d.audioReadingEnabled,
            audioReadingRequired: aDoc.audioReadingRequired ?? d.audioReadingRequired,
            podcastWorkshopConfig: aDoc.podcastWorkshopConfig ?? d.podcastWorkshopConfig,
          };
        }

        setLesson(resolvedLesson);
        const resolvedPodcastConfig = readPodcastWorkshopConfig(
          resolvedLesson?.podcastWorkshopConfig ?? aDoc.podcastWorkshopConfig,
          String(resolvedLesson?.sourceText ?? resolvedLesson?.text ?? "")
        );
        setPodcastWorkshopSubmission(createPodcastWorkshopSubmission(resolvedPodcastConfig));

        const isGeometryResolved =
          String(resolvedLesson?.lessonType ?? "").trim().toLowerCase() === "math_geometry" ||
          String(resolvedLesson?.taskType ?? "").trim().toLowerCase() === "math_geometry" ||
          isMathWorksheet(resolvedLesson?.mathWorksheet);

        translationEpoch.current += 1;
        setTranslatedText(null);
        setTranslatedSections(null);
        setTranslatedTasks(null);
        setTranslateErr(null);
        setTeacherTranslation(null);
        setTeacherFeedbackTranslating(false);
        setTeacherFeedbackTtsBusy(null);
        setTaskTranslationOpen({});
        setTtsErrRef.current(null);
        setTtsBusyRef.current(null);
        stopAudioRef.current();

        setSubmitted(false);
        setSubmissionId(null);
        setMsg(null);
        setAnswers({});
        setAudioReadingSubmission(null);
        setPodcastWorkshopSubmission(createPodcastWorkshopSubmission(resolvedPodcastConfig));

        setReadingTestStarted(false);
        setReadingTestFinished(false);
        setReadingTestSecondsLeft(readingTestTotalSeconds);

        setLiveStatus(null);
        setLiveTeacherText(null);
        setLiveTeacherUpdatedAt(null);
        setLiveUpdatedAt(null);
        setLiveAuto(null);
        setLiveGeometryAuto(null);
        setLiveReadingTimerResult(null);

        const loadSubmission = async (subId: string) => {
          const sRef = doc(db, "spaces", spaceId, "lessons", assignmentId, "submissions", subId);
          const sSnap = await getDoc(sRef);

          if (!sSnap.exists()) return false;

          const sd = (sSnap.data() as SubmissionDoc) ?? {};
          const owner = typeof sd.uid === "string" ? sd.uid : null;
          const ownerParticipant =
            typeof (sd as Record<string, unknown>).participantId === "string"
              ? String((sd as Record<string, unknown>).participantId).trim()
              : null;
          if (owner && owner !== user.uid && ownerParticipant !== currentParticipantId) return false;

          const sStatus = normalizeStatus(getSubmissionStatus(sd));
          setLiveStatus(sStatus);
          setSubmitted(isFinalSubmissionStatus(sStatus));
          setLiveTeacherText(sd.teacherFeedback?.text ? String(sd.teacherFeedback.text).trim() : null);
          setLiveTeacherUpdatedAt(toDateString(sd.teacherFeedback?.updatedAt) ?? null);
          setLiveUpdatedAt(toDateString(sd.updatedAt) ?? null);
          setLiveReadingTimerResult(readReadingTimerResult(sd));

          const nextAnswers = isGeometryResolved
            ? (normalizeGeometryAnswersByTaskId(sd.answersByTaskId) as unknown as AnswersMap)
            : (
              sd.answers && typeof sd.answers === "object" && !Array.isArray(sd.answers)
                ? (sd.answers as AnswersMap)
                : {}
            );

          if (Object.keys(nextAnswers).length > 0) {
            setAnswers(nextAnswers);
          }

          const storedAudioReading = await resolveStudentAudioForPlayback(
            readAudioReadingSubmission((sd as Record<string, unknown>).audioReading)
          ).catch(() => null);
          if (storedAudioReading || sStatus !== "draft") {
            setAudioReadingSubmission(storedAudioReading);
          }
          const storedPodcastWorkshop = await resolvePodcastAudioForPlayback(
            readPodcastWorkshopSubmission(
              (sd as Record<string, unknown>).podcastWorkshop,
              resolvedPodcastConfig
            )
          ).catch(() =>
            readPodcastWorkshopSubmission(
              (sd as Record<string, unknown>).podcastWorkshop,
              resolvedPodcastConfig
            )
          );
          setPodcastWorkshopSubmission(storedPodcastWorkshop);

          if (isGeometryResolved) {
            setLiveGeometryAuto((sd.auto as GeometryAutoResult | null) ?? null);
            setLiveAuto(null);
          } else {
            setLiveAuto(readAutoGrade(sd));
            setLiveGeometryAuto(null);
          }

          if (sStatus === "needs_work" || sStatus === "draft") {
            setEditingSubmissionId(subId);
          } else {
            setEditingSubmissionId(null);
            if (sStatus === "submitted" || sStatus === "reviewed" || sStatus === "approved") {
              setReadingTestStarted(true);
              setReadingTestFinished(true);
            }
          }

          return true;
        };

        const autoId = `${spaceId}_${assignmentId}_${currentParticipantId}`;
        let loadedSubmission = false;

        if (sid && sid !== autoId) {
          try {
            loadedSubmission = await loadSubmission(sid);
            if (!loadedSubmission) {
              setMsg(t("messages.submissionNotFound"));
              setEditingSubmissionId(null);
            }
          } catch (e: unknown) {
            if (!isPermissionDenied(e)) throw e;
            setMsg(t("messages.submissionNotFound"));
            setEditingSubmissionId(null);
          }
        }

        if (!loadedSubmission) {
          try {
            let found = await loadSubmission(autoId);

            if (!found && currentParticipantId !== user.uid) {
              const legacyOwnId = `${spaceId}_${assignmentId}_${user.uid}`;
              found = await loadSubmission(legacyOwnId);
              if (found) {
                setSubmissionId(autoId);
                setEditingSubmissionId(autoId);
              }
            }

            if (!found) setEditingSubmissionId(null);
          } catch (e: unknown) {
            if (!isPermissionDenied(e)) throw e;
            setEditingSubmissionId(null);
          }
        }
      } catch (e: unknown) {
        if (!alive) return;

        if (isPermissionDenied(e)) setErr(t("errors.permissionDenied"));
        else {
          const m = (e as { message?: unknown })?.message;
          setErr(typeof m === "string" ? m : t("errors.generic"));
        }
      } finally {
        if (alive) setLoading(false);
      }
    };

    void run();

    return () => {
      alive = false;
    };
  }, [
    spaceId,
    assignmentId,
    sid,
    isTeacherPreview,
    t,
    readingTestTotalSeconds,
  ]);

  useEffect(() => {
    if (!spaceId || !assignmentId) return;
    if (!uid) return;

    const activeSubId = (submissionId || editingSubmissionId || sid || "").trim();
    if (!activeSubId) return;

    const sRef = doc(db, "spaces", spaceId, "lessons", assignmentId, "submissions", activeSubId);

    const unsub = onSnapshot(
      sRef,
      (snap) => {
        if (!snap.exists()) return;

        const sd = (snap.data() as SubmissionDoc) ?? {};
        const owner = typeof sd.uid === "string" ? sd.uid : null;
        const ownerParticipant =
          typeof (sd as Record<string, unknown>).participantId === "string"
            ? String((sd as Record<string, unknown>).participantId).trim()
            : null;
        if (owner && owner !== uid && ownerParticipant !== participantId) return;

        const sStatus = normalizeStatus(getSubmissionStatus(sd));
        setLiveStatus(sStatus);
        setSubmitted(isFinalSubmissionStatus(sStatus));

        const tText = sd.teacherFeedback?.text ? String(sd.teacherFeedback.text).trim() : "";
        setLiveTeacherText(tText ? tText : null);

        setLiveTeacherUpdatedAt(toDateString(sd.teacherFeedback?.updatedAt) ?? null);
        setLiveUpdatedAt(toDateString(sd.updatedAt) ?? null);
        setLiveReadingTimerResult(readReadingTimerResult(sd));

        if (isGeometryAssignment) {
          setLiveGeometryAuto((sd.auto as GeometryAutoResult | null) ?? null);
          setLiveAuto(null);

          const nextAnswers = normalizeGeometryAnswersByTaskId(sd.answersByTaskId);
          if (Object.keys(nextAnswers).length > 0) {
            setAnswers(nextAnswers as unknown as AnswersMap);
          }
        } else {
          setLiveAuto(readAutoGrade(sd));
          setLiveGeometryAuto(null);
        }

        void resolveStudentAudioForPlayback(
          readAudioReadingSubmission((sd as Record<string, unknown>).audioReading)
        )
          .catch(() => null)
          .then((storedAudioReading) => {
            if (storedAudioReading || sStatus !== "draft") {
              setAudioReadingSubmission(storedAudioReading);
            }
          });

        void resolvePodcastAudioForPlayback(
          readPodcastWorkshopSubmission(
            (sd as Record<string, unknown>).podcastWorkshop,
            podcastWorkshopConfig
          )
        )
          .catch(() =>
            readPodcastWorkshopSubmission(
              (sd as Record<string, unknown>).podcastWorkshop,
              podcastWorkshopConfig
            )
          )
          .then(setPodcastWorkshopSubmission);

        if (sStatus === "needs_work" || sStatus === "draft") {
          setEditingSubmissionId(activeSubId);
        } else {
          setEditingSubmissionId(null);
        }

        if (sStatus === "submitted" || sStatus === "reviewed" || sStatus === "approved") {
          setReadingTestStarted(true);
          setReadingTestFinished(true);
        }
      },
      () => { }
    );

    return () => unsub();
  }, [
    spaceId,
    assignmentId,
    uid,
    participantId,
    sid,
    submissionId,
    editingSubmissionId,
    isGeometryAssignment,
    podcastWorkshopConfig,
  ]);

  const saveDraft = useCallback(
    async (manual = false) => {
      if (roomClosed || !spaceId || !assignmentId || !uid) return;
      if (submitted) return;
      if (isLockedByTeacher()) return;
      if (isReadingTest) return;
      if (submitting) return;

      if (manual) setDraftSaving(true);
      setErr(null);
      if (manual) setMsg(null);

      try {
        const activeParticipantId = participantId || uid;
        const subId = buildSubmissionId(spaceId, assignmentId, activeParticipantId, editingSubmissionId);

        const isGeometryDraft = isGeometryAssignment && !!geometryWorksheet;
        const isArithmeticDraft = isArithmeticAssignment && !!arithmeticWorksheet;
        const isLengthDraft = isLengthAssignment && !!lengthWorksheet;
        const isEquationDraft = isEquationAssignment && !!equationWorksheet;
        const isPercentageDraft = isPercentageAssignment && !!percentageWorksheet;
        const isAlgebraDraft = isAlgebraAssignment && !!algebraWorksheet;
        const isPowersDraft = isPowersAssignment && !!powersWorksheet;
        const isFactorizationDraft = isFactorizationAssignment && !!factorizationWorksheet;
        const isPlaceValueDraft = isPlaceValueAssignment && !!placeValueWorksheet;
        const isWordProblemsDraft = isWordProblemsAssignment && !!wordProblemsWorksheet;
        const isVolumeDraft = isVolumeAssignment && !!volumeWorksheet;
        const isPythagorasDraft = isPythagorasAssignment && !!pythagorasWorksheet;
        const isSequencesDraft = isSequencesAssignment && !!sequencesWorksheet;
        const isOrderOperationsDraft = isOrderOperationsAssignment && !!orderOperationsWorksheet;
        const isFunctionsDraft = isFunctionsAssignment && !!functionsWorksheet;
        const isAnglesDraft = isAnglesAssignment && !!anglesWorksheet;
        const isProbabilityDraft = isProbabilityAssignment && !!probabilityWorksheet;
        const isScaleDraft = isScaleAssignment && !!scaleWorksheet;
        const isCoordinatesDraft = isCoordinatesAssignment && !!coordinatesWorksheet;
        const isStatisticsDraft = isStatisticsAssignment && !!statisticsWorksheet;
        const isClockDraft = isClockAssignment && !!clockWorksheet;
        const isNumberLineDraft = isNumberLineAssignment && !!numberLineWorksheet;
        const isComparisonDraft = isComparisonAssignment && !!comparisonWorksheet;
        const normalizedGeometryAnswers = isGeometryDraft
          ? normalizeGeometryAnswersByTaskId(answers)
          : null;

        const currentDraftStatus =
          normalizeStatus(liveStatus) === "needs_work" ? "needs_work" : "draft";
        const persistedPodcastWorkshop = isPodcastWorkshop
          ? await uploadPodcastAudio({
            spaceId,
            assignmentId,
            submissionId: subId,
            studentIdentityId: activeParticipantId,
            submission: podcastWorkshopSubmission,
          })
          : null;

        const basePayload: Record<string, unknown> = stripUndefinedDeep({
          spaceId,
          assignmentId,
          sourceType: assignment?.sourceType ?? null,
          sourceId: assignment?.sourceId ?? null,
          title: assignment?.title ?? lesson?.title ?? null,
          level: assignment?.level ?? lesson?.level ?? null,
          language: assignment?.language ?? lesson?.language ?? null,
          uid,
          participantId: activeParticipantId,
          isAnon,
          status: currentDraftStatus,

          taskType: isAlgebraDraft ? "math_algebra" : isPowersDraft ? "math_powers" : isFactorizationDraft ? "math_factorization" : isPlaceValueDraft ? "math_place_value" : isWordProblemsDraft ? "math_word_problems" : isVolumeDraft ? "math_volume" : isPythagorasDraft ? "math_pythagoras" : isSequencesDraft ? "math_sequences" : isOrderOperationsDraft ? "math_order_operations" : isFunctionsDraft ? "math_functions" : isAnglesDraft ? "math_angles" : isProbabilityDraft ? "math_probability" : isScaleDraft ? "math_scale" : isCoordinatesDraft ? "math_coordinates" : isStatisticsDraft ? "math_statistics" : isClockDraft ? "math_clock" : isNumberLineDraft ? "math_number_line" : isEquationDraft ? "math_equations" : isPercentageDraft ? "math_percentage" : isComparisonDraft ? "math_comparison" : isLengthDraft ? "math_measurement" : isGeometryDraft
            ? "math_geometry"
            : isArithmeticDraft
              ? "math_arithmetic"
              : null,
          lessonType: isAlgebraDraft ? "math_algebra" : isPowersDraft ? "math_powers" : isFactorizationDraft ? "math_factorization" : isPlaceValueDraft ? "math_place_value" : isWordProblemsDraft ? "math_word_problems" : isVolumeDraft ? "math_volume" : isPythagorasDraft ? "math_pythagoras" : isSequencesDraft ? "math_sequences" : isOrderOperationsDraft ? "math_order_operations" : isFunctionsDraft ? "math_functions" : isAnglesDraft ? "math_angles" : isProbabilityDraft ? "math_probability" : isScaleDraft ? "math_scale" : isCoordinatesDraft ? "math_coordinates" : isStatisticsDraft ? "math_statistics" : isClockDraft ? "math_clock" : isNumberLineDraft ? "math_number_line" : isEquationDraft ? "math_equations" : isPercentageDraft ? "math_percentage" : isComparisonDraft ? "math_comparison" : isLengthDraft ? "math_measurement" : isGeometryDraft
            ? "math_geometry"
            : isArithmeticDraft
              ? "math_arithmetic"
              : lesson?.lessonType ?? null,
          contentType: isAlgebraDraft ? "algebra_worksheet" : isPowersDraft ? "powers_worksheet" : isFactorizationDraft ? "factorization_worksheet" : isPlaceValueDraft ? "place_value_worksheet" : isWordProblemsDraft ? "word_problems_worksheet" : isVolumeDraft ? "volume_worksheet" : isPythagorasDraft ? "pythagoras_worksheet" : isSequencesDraft ? "sequences_worksheet" : isOrderOperationsDraft ? "order_operations_worksheet" : isFunctionsDraft ? "functions_worksheet" : isAnglesDraft ? "angles_worksheet" : isProbabilityDraft ? "probability_worksheet" : isScaleDraft ? "scale_worksheet" : isCoordinatesDraft ? "coordinates_worksheet" : isStatisticsDraft ? "statistics_worksheet" : isClockDraft ? "clock_worksheet" : isNumberLineDraft ? "number_line_worksheet" : isEquationDraft ? "equations_worksheet" : isPercentageDraft ? "percentage_worksheet" : isComparisonDraft ? "comparison_worksheet" : isLengthDraft ? "measurement_worksheet" : isGeometryDraft
            ? null
            : isArithmeticDraft
              ? "arithmetic_worksheet"
              : lesson?.contentType ?? null,
          mathWorksheet: isAlgebraDraft ? algebraWorksheet : isPowersDraft ? powersWorksheet : isFactorizationDraft ? factorizationWorksheet : isPlaceValueDraft ? placeValueWorksheet : isWordProblemsDraft ? wordProblemsWorksheet : isVolumeDraft ? volumeWorksheet : isPythagorasDraft ? pythagorasWorksheet : isSequencesDraft ? sequencesWorksheet : isOrderOperationsDraft ? orderOperationsWorksheet : isFunctionsDraft ? functionsWorksheet : isAnglesDraft ? anglesWorksheet : isProbabilityDraft ? probabilityWorksheet : isScaleDraft ? scaleWorksheet : isCoordinatesDraft ? coordinatesWorksheet : isStatisticsDraft ? statisticsWorksheet : isClockDraft ? clockWorksheet : isNumberLineDraft ? numberLineWorksheet : isEquationDraft ? equationWorksheet : isPercentageDraft ? percentageWorksheet : isComparisonDraft ? comparisonWorksheet : isGeometryDraft ? geometryWorksheet : null,
          arithmeticWorksheet: isArithmeticDraft ? arithmeticWorksheet : null,
          measurementWorksheet: isLengthDraft ? lengthWorksheet : null,
          mathType: isArithmeticDraft ? "arithmetic" : lesson?.mathType ?? null,

          answers: isGeometryDraft ? normalizedGeometryAnswers : answers,
          answersByTaskId: isGeometryDraft ? normalizedGeometryAnswers : undefined,
          audioReading: undefined,
          podcastWorkshop: isPodcastWorkshop ? persistedPodcastWorkshop : undefined,

          auto: null,

          startedAt: Date.now(),
          timeSpentSeconds: 0,
          updatedAt: serverTimestamp(),
          auth: { isAnon, uid, participantId: activeParticipantId },
        });
        basePayload.audioReading = deleteField();

        await saveSubmissionDocuments(
          spaceId,
          assignmentId,
          subId,
          basePayload,
          !editingSubmissionId || editingSubmissionId !== subId
        );

        setSubmissionId(subId);
        setEditingSubmissionId(subId);
        setLiveStatus(currentDraftStatus);
        setSubmitted(false);
        setLiveAuto(null);
        setLiveGeometryAuto(null);
        setLiveReadingTimerResult(null);
        if (persistedPodcastWorkshop) {
          setPodcastWorkshopSubmission(await resolvePodcastAudioForPlayback(persistedPodcastWorkshop));
        }

        if (manual) setMsg(t("messages.draftSaved"));
      } catch (e: unknown) {
        if (isPermissionDenied(e)) setErr(t("errors.permissionDenied"));
        else {
          const m = (e as { message?: unknown })?.message;
          setErr(typeof m === "string" ? m : t("errors.submitFailed"));
        }
      } finally {
        if (manual) setDraftSaving(false);
      }
    },
    [
      spaceId,
      assignmentId,
      uid,
      participantId,
      roomClosed,
      submitted,
      isLockedByTeacher,
      isReadingTest,
      submitting,
      editingSubmissionId,
      isGeometryAssignment,
      geometryWorksheet,
      isArithmeticAssignment,
      arithmeticWorksheet,
      isLengthAssignment,
      lengthWorksheet,
      isEquationAssignment,
      isPercentageAssignment,
      equationWorksheet,
      percentageWorksheet,
      isAlgebraAssignment,
      isPowersAssignment,
      isFactorizationAssignment,
      isPlaceValueAssignment,
      isWordProblemsAssignment,
      isVolumeAssignment,
      isPythagorasAssignment,
      isSequencesAssignment,
      isOrderOperationsAssignment,
      isFunctionsAssignment,
      isAnglesAssignment,
      isProbabilityAssignment,
      isScaleAssignment,
      isCoordinatesAssignment,
      isStatisticsAssignment,
      isClockAssignment,
      isNumberLineAssignment,
      algebraWorksheet,
      powersWorksheet,
      factorizationWorksheet,
      placeValueWorksheet,
      wordProblemsWorksheet,
      volumeWorksheet,
      pythagorasWorksheet,
      sequencesWorksheet,
      orderOperationsWorksheet,
      functionsWorksheet,

      anglesWorksheet,
      probabilityWorksheet,
      scaleWorksheet,
      coordinatesWorksheet,
      statisticsWorksheet,
      clockWorksheet,
      numberLineWorksheet,
      isComparisonAssignment,
      comparisonWorksheet,
      answers,
      isPodcastWorkshop,
      podcastWorkshopSubmission,
      liveStatus,
      assignment,
      lesson,
      isAnon,
      t,
    ]
  );

  const lastAutoSaveRef = useRef<number>(0);

  useEffect(() => {
    if (!uid || !spaceId || !assignmentId) return;
    if (!isPodcastWorkshop) return;
    if (submitted) return;
    if (submitting) return;
    if (isLockedByTeacher()) return;
    if (isReadingTest) return;

    const now = Date.now();
    if (now - lastAutoSaveRef.current < 1200) return;

    const timer = window.setTimeout(() => {
      lastAutoSaveRef.current = Date.now();
      void saveDraft(false);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [
    answers,
    podcastWorkshopSubmission,
    isPodcastWorkshop,
    uid,
    spaceId,
    assignmentId,
    submitted,
    submitting,
    isReadingTest,
    isLockedByTeacher,
    saveDraft,
  ]);

  const submitToSpace = useCallback(
    async (
      mode: "manual" | "timeout" = "manual",
      explicitAnswers?: AnswersMap,
      progressOverride?: ReadingProgress
    ) => {
      if (roomClosed || !spaceId || !assignmentId || !uid) return;
      if (submitted) return;

      if (isPodcastWorkshop && podcastWorkshopActiveRoom !== "final") {
        setErr(null);
        setMsg(t("podcastWorkshop.goToFinalBeforeSubmit"));
        return;
      }

      const activePodcastConfig = isPodcastWorkshop ? podcastWorkshopConfig : null;
      if (activePodcastConfig && activePodcastConfig.evaluationEnabled !== false) {
        const hasFinalReflection = podcastWorkshopSubmission.notes.trim().length > 0;
        if (!hasFinalReflection) {
          setErr(null);
          setMsg(t("podcastWorkshop.finalReflectionRequired"));
          return;
        }

        const criteriaCount = activePodcastConfig.criteria.length;
        const checkedCriteriaCount = Array.from({ length: criteriaCount }, (_, index) => {
          return podcastWorkshopSubmission.selfAssessment[`criterion_${index}`] === true;
        }).filter(Boolean).length;

        if (criteriaCount > 0 && checkedCriteriaCount < criteriaCount) {
          setErr(null);
          setMsg(t("podcastWorkshop.criteriaRequired"));
          return;
        }
      }

      if ((sid || editingSubmissionId) && editingSubmissionId == null) {
        setErr(null);
        setMsg(t("messages.lockedNoChanges"));
        return;
      }

      if (isLockedByTeacher()) {
        setErr(null);
        setMsg(t("messages.lockedNoChanges"));
        return;
      }

      setSubmitting(true);
      setErr(null);
      setMsg(null);

      try {
        const finalAnswers = explicitAnswers ?? answersRef.current;
        const normalizedGeometryAnswers = isGeometryAssignment
          ? normalizeGeometryAnswersByTaskId(finalAnswers)
          : null;

        const activeParticipantId = participantId || uid;
        const subId = buildSubmissionId(spaceId, assignmentId, activeParticipantId, editingSubmissionId);

        let persistedAudioReading: AudioReadingSubmission | null = null;
        if (audioReadingEnabled && audioReadingSubmission) {
          try {
            persistedAudioReading = await uploadStudentAudioAsset({
              spaceId,
              assignmentId,
              submissionId: subId,
              uid,
              activityType: "audio_reading",
              asset: audioReadingSubmission,
            });
          } catch {
            throw new Error(t("audioReading.errors.uploadFailed"));
          }
        }
        const persistedPodcastWorkshop = isPodcastWorkshop
          ? await uploadPodcastAudio({
            spaceId,
            assignmentId,
            submissionId: subId,
            studentIdentityId: activeParticipantId,
            submission: podcastWorkshopSubmission,
          })
          : null;

        let auto: unknown = grammarTasks ? gradeGrammar(grammarTasks, finalAnswers) : computeAutoGrade(tasksOriginal, finalAnswers);

        if (isGeometryAssignment && geometryWorksheet) {
          const geometryAuto = gradeGeometryWorksheet(
            geometryWorksheet,
            normalizedGeometryAnswers ?? {}
          );
          auto = geometryAuto;
        }

        if (isFractionAssignment && fractionWorksheet) {
          auto = gradeFractionWorksheet(fractionWorksheet, finalAnswers);
        }

        if (isArithmeticAssignment && arithmeticWorksheet) {
          auto = gradeArithmeticWorksheet(arithmeticWorksheet, finalAnswers);
        }
        if (isEquationAssignment && equationWorksheet) {
          auto = gradeEquationWorksheet(equationWorksheet, finalAnswers);
        }
        if (isPercentageAssignment && percentageWorksheet) {
          auto = gradePercentageWorksheet(percentageWorksheet, finalAnswers);
        }
        if (isAlgebraAssignment && algebraWorksheet) {
          auto = gradeAlgebraWorksheet(algebraWorksheet, finalAnswers);
        } else if (isPowersAssignment && powersWorksheet) {
          auto = gradePowersWorksheet(powersWorksheet, finalAnswers);
        } else if (isFactorizationAssignment && factorizationWorksheet) {
          auto = gradeFactorizationWorksheet(factorizationWorksheet, finalAnswers);
        }
        if (isPlaceValueAssignment && placeValueWorksheet) {
          auto = gradePlaceValueWorksheet(placeValueWorksheet, finalAnswers);
        }
        if (isWordProblemsAssignment && wordProblemsWorksheet) {
          auto = gradeWordProblemsWorksheet(wordProblemsWorksheet, finalAnswers);
        }
        if (isVolumeAssignment && volumeWorksheet) {
          auto = gradeVolumeWorksheet(volumeWorksheet, finalAnswers);
        }
        if (isPythagorasAssignment && pythagorasWorksheet) {
          auto = gradePythagorasWorksheet(pythagorasWorksheet, finalAnswers);
        }
        if (isSequencesAssignment && sequencesWorksheet) {
          auto = gradeSequencesWorksheet(sequencesWorksheet, finalAnswers);
        }
        if (isOrderOperationsAssignment && orderOperationsWorksheet) {
          auto = gradeOrderOperationsWorksheet(orderOperationsWorksheet, finalAnswers);
        }
        if (isFunctionsAssignment && functionsWorksheet) {
          auto = gradeFunctionsWorksheet(functionsWorksheet, finalAnswers);
        }
        if (isAnglesAssignment && anglesWorksheet) {
          auto = gradeAnglesWorksheet(anglesWorksheet, finalAnswers);
        }
        if (isProbabilityAssignment && probabilityWorksheet) {
          auto = gradeProbabilityWorksheet(probabilityWorksheet, finalAnswers);
        }
        if (isScaleAssignment && scaleWorksheet) {
          auto = gradeScaleWorksheet(scaleWorksheet, finalAnswers);
        }
        if (isCoordinatesAssignment && coordinatesWorksheet) {
          auto = gradeCoordinatesWorksheet(coordinatesWorksheet, finalAnswers);
        }
        if (isStatisticsAssignment && statisticsWorksheet) {
          auto = gradeStatisticsWorksheet(statisticsWorksheet, finalAnswers);
        }
        if (isClockAssignment && clockWorksheet) {
          auto = gradeClockWorksheet(clockWorksheet, finalAnswers);
        }
        if (isNumberLineAssignment && numberLineWorksheet) {
          auto = gradeNumberLineWorksheet(numberLineWorksheet, finalAnswers);
        }
        if (isComparisonAssignment && comparisonWorksheet) {
          auto = gradeComparisonWorksheet(comparisonWorksheet, finalAnswers);
        }
        if (isLengthAssignment && lengthWorksheet) {
          auto = gradeLengthWorksheet(lengthWorksheet, finalAnswers);
        }

        const readingTestSecondsLeftAtSubmit =
          isReadingTest
            ? mode === "timeout"
              ? 0
              : progressOverride?.secondsLeft ?? readingTestSecondsLeft
            : null;

        const readingTestTimeSpentSeconds =
          isReadingTest && readingTestTotalSeconds != null
            ? Math.max(
              0,
              Math.min(
                readingTestTotalSeconds,
                readingTestTotalSeconds -
                (readingTestSecondsLeftAtSubmit ?? readingTestTotalSeconds)
              )
            )
            : null;

        const readingTimerResult: ReadingTestTimerResult | null = isReadingTest
          ? {
            timeLimitSeconds: readingTestTotalSeconds,
            timeSpentSeconds: readingTestTimeSpentSeconds,
            secondsLeftAtSubmit: readingTestSecondsLeftAtSubmit,
            timedOut: mode === "timeout",
            submittedManually: mode === "manual",
          }
          : null;

        const basePayload: Record<string, unknown> = stripUndefinedDeep({
          spaceId,
          assignmentId,
          sourceType: assignment?.sourceType ?? null,
          sourceId: assignment?.sourceId ?? null,
          title: assignment?.title ?? lesson?.title ?? null,
          level: assignment?.level ?? lesson?.level ?? null,
          language: assignment?.language ?? lesson?.language ?? null,
          uid,
          participantId: activeParticipantId,
          isAnon,
          status: "submitted",

          taskType: isAlgebraAssignment ? "math_algebra" : isPowersAssignment ? "math_powers" : isFactorizationAssignment ? "math_factorization" : isPlaceValueAssignment ? "math_place_value" : isWordProblemsAssignment ? "math_word_problems" : isVolumeAssignment ? "math_volume" : isPythagorasAssignment ? "math_pythagoras" : isSequencesAssignment ? "math_sequences" : isOrderOperationsAssignment ? "math_order_operations" : isFunctionsAssignment ? "math_functions" : isAnglesAssignment ? "math_angles" : isProbabilityAssignment ? "math_probability" : isScaleAssignment ? "math_scale" : isCoordinatesAssignment ? "math_coordinates" : isStatisticsAssignment ? "math_statistics" : isClockAssignment ? "math_clock" : isNumberLineAssignment ? "math_number_line" : isEquationAssignment ? "math_equations" : isPercentageAssignment ? "math_percentage" : isComparisonAssignment ? "math_comparison" : isLengthAssignment ? "math_measurement" : isGeometryAssignment
            ? "math_geometry"
            : isFractionAssignment
              ? "math_fractions"
              : isArithmeticAssignment
                ? "math_arithmetic"
                : null,

          lessonType: isAlgebraAssignment ? "math_algebra" : isPowersAssignment ? "math_powers" : isFactorizationAssignment ? "math_factorization" : isPlaceValueAssignment ? "math_place_value" : isWordProblemsAssignment ? "math_word_problems" : isVolumeAssignment ? "math_volume" : isPythagorasAssignment ? "math_pythagoras" : isSequencesAssignment ? "math_sequences" : isOrderOperationsAssignment ? "math_order_operations" : isFunctionsAssignment ? "math_functions" : isAnglesAssignment ? "math_angles" : isProbabilityAssignment ? "math_probability" : isScaleAssignment ? "math_scale" : isCoordinatesAssignment ? "math_coordinates" : isStatisticsAssignment ? "math_statistics" : isClockAssignment ? "math_clock" : isNumberLineAssignment ? "math_number_line" : isEquationAssignment ? "math_equations" : isPercentageAssignment ? "math_percentage" : isComparisonAssignment ? "math_comparison" : isLengthAssignment ? "math_measurement" : isGeometryAssignment
            ? "math_geometry"
            : isFractionAssignment
              ? "math_fractions"
              : isArithmeticAssignment
                ? "math_arithmetic"
                : lesson?.lessonType ?? null,

          mathWorksheet: isAlgebraAssignment ? algebraWorksheet : isPowersAssignment ? powersWorksheet : isFactorizationAssignment ? factorizationWorksheet : isPlaceValueAssignment ? placeValueWorksheet : isWordProblemsAssignment ? wordProblemsWorksheet : isVolumeAssignment ? volumeWorksheet : isPythagorasAssignment ? pythagorasWorksheet : isSequencesAssignment ? sequencesWorksheet : isOrderOperationsAssignment ? orderOperationsWorksheet : isFunctionsAssignment ? functionsWorksheet : isAnglesAssignment ? anglesWorksheet : isProbabilityAssignment ? probabilityWorksheet : isScaleAssignment ? scaleWorksheet : isCoordinatesAssignment ? coordinatesWorksheet : isStatisticsAssignment ? statisticsWorksheet : isClockAssignment ? clockWorksheet : isNumberLineAssignment ? numberLineWorksheet : isEquationAssignment ? equationWorksheet : isPercentageAssignment ? percentageWorksheet : isComparisonAssignment ? comparisonWorksheet : isGeometryAssignment ? geometryWorksheet : null,
          fractionWorksheet: isFractionAssignment ? fractionWorksheet : null,
          arithmeticWorksheet: isArithmeticAssignment ? arithmeticWorksheet : null,
          measurementWorksheet: isLengthAssignment ? lengthWorksheet : null,
          mathType: isFractionAssignment
            ? "fractions"
            : isArithmeticAssignment
              ? "arithmetic"
              : lesson?.mathType ?? null,
          contentType: isAlgebraAssignment ? "algebra_worksheet" : isPowersAssignment ? "powers_worksheet" : isFactorizationAssignment ? "factorization_worksheet" : isPlaceValueAssignment ? "place_value_worksheet" : isWordProblemsAssignment ? "word_problems_worksheet" : isVolumeAssignment ? "volume_worksheet" : isPythagorasAssignment ? "pythagoras_worksheet" : isSequencesAssignment ? "sequences_worksheet" : isOrderOperationsAssignment ? "order_operations_worksheet" : isFunctionsAssignment ? "functions_worksheet" : isAnglesAssignment ? "angles_worksheet" : isProbabilityAssignment ? "probability_worksheet" : isScaleAssignment ? "scale_worksheet" : isCoordinatesAssignment ? "coordinates_worksheet" : isStatisticsAssignment ? "statistics_worksheet" : isClockAssignment ? "clock_worksheet" : isNumberLineAssignment ? "number_line_worksheet" : isEquationAssignment ? "equations_worksheet" : isPercentageAssignment ? "percentage_worksheet" : isComparisonAssignment ? "comparison_worksheet" : isLengthAssignment ? "measurement_worksheet" : isFractionAssignment
            ? "fraction_worksheet"
            : isArithmeticAssignment
              ? "arithmetic_worksheet"
              : lesson?.contentType ?? null,

          answers: isGeometryAssignment ? normalizedGeometryAnswers : finalAnswers,
          answersByTaskId: isGeometryAssignment ? normalizedGeometryAnswers : undefined,
          audioReading: audioReadingEnabled ? persistedAudioReading : null,
          podcastWorkshop: isPodcastWorkshop ? persistedPodcastWorkshop : undefined,

          auto,

          submittedAt: Date.now(),

          readingTestTimeLimitSeconds: isReadingTest ? readingTestTotalSeconds : null,
          readingTestTimeSpentSeconds,
          readingTestSecondsLeftAtSubmit,
          readingTestTimedOut: isReadingTest ? mode === "timeout" : false,
          readingTestSubmittedManually: isReadingTest ? mode === "manual" : false,
          readingTimerResult,

          updatedAt: serverTimestamp(),
          auth: { isAnon, uid, participantId: activeParticipantId },
        });

        await saveSubmissionDocuments(
          spaceId,
          assignmentId,
          subId,
          basePayload,
          !editingSubmissionId || editingSubmissionId !== subId
        );

        setSubmissionId(subId);
        if (persistedAudioReading) {
          setAudioReadingSubmission({
            ...persistedAudioReading,
            audioDataUrl: audioReadingSubmission?.audioDataUrl,
          });
        }
        if (persistedPodcastWorkshop) {
          setPodcastWorkshopSubmission(await resolvePodcastAudioForPlayback(persistedPodcastWorkshop));
        }
        setEditingSubmissionId(null);
        setSubmitted(true);
        setReadingTestFinished(true);
        setReadingTestSecondsLeft((prev) => (mode === "timeout" ? 0 : prev));
        setLiveStatus("submitted");
        setLiveReadingTimerResult(readingTimerResult);

        if (isGeometryAssignment) {
          setLiveGeometryAuto((auto as GeometryAutoResult) ?? null);
          setLiveAuto(null);
        } else {
          setLiveAuto(auto as AutoGrade);
          setLiveGeometryAuto(null);
        }

        if (mode === "timeout") {
          setMsg("Takk for innsatsen. Tiden er ute, og læreren har mottatt svaret ditt.");
        } else {
          setMsg(editingSubmissionId ? t("messages.resubmitted") : t("messages.submitted"));
        }

        if (isArithmeticAssignment && arithmeticWorksheet) {
          setArithmeticFeedbackRequest((request) => request + 1);
        } else if (isGeometryAssignment && geometryWorksheet) {
          setGeometryFeedbackRequest((request) => request + 1);
        } else if (isFractionAssignment && fractionWorksheet) {
          setFractionFeedbackRequest((request) => request + 1);
        } else if (isLengthAssignment && lengthWorksheet) {
          setMeasurementFeedbackRequest((request) => request + 1);
        } else if (isComparisonAssignment && comparisonWorksheet) {
          setComparisonFeedbackRequest((request) => request + 1);
        } else if (isPercentageAssignment && percentageWorksheet) {
          setPercentageFeedbackRequest((request) => request + 1);
        } else if (isEquationAssignment && equationWorksheet) {
          setEquationFeedbackRequest((request) => request + 1);
        } else if (isNumberLineAssignment && numberLineWorksheet) {
          setNumberLineFeedbackRequest((request) => request + 1);
        } else if (isClockAssignment && clockWorksheet) {
          setClockFeedbackRequest((request) => request + 1);
        } else if (isStatisticsAssignment && statisticsWorksheet) {
          setStatisticsFeedbackRequest((request) => request + 1);
        } else if (isCoordinatesAssignment && coordinatesWorksheet) {
          setCoordinatesFeedbackRequest((request) => request + 1);
        } else if (isWordProblemsAssignment && wordProblemsWorksheet) {
          setWordProblemsFeedbackRequest((request) => request + 1);
        } else if (isPlaceValueAssignment && placeValueWorksheet) {
          setPlaceValueFeedbackRequest((request) => request + 1);
        } else if (isFactorizationAssignment && factorizationWorksheet) {
          setFactorizationFeedbackRequest((request) => request + 1);
        } else if (isPowersAssignment && powersWorksheet) {
          setPowersFeedbackRequest((request) => request + 1);
        } else if (isAlgebraAssignment && algebraWorksheet) {
          setAlgebraFeedbackRequest((request) => request + 1);
        } else if (isVolumeAssignment && volumeWorksheet) {
          setVolumeFeedbackRequest((request) => request + 1);
        } else if (isPythagorasAssignment && pythagorasWorksheet) {
          setPythagorasFeedbackRequest((request) => request + 1);
        } else if (isOrderOperationsAssignment && orderOperationsWorksheet) {
          setOrderOperationsFeedbackRequest((request) => request + 1);
        } else if (isFunctionsAssignment && functionsWorksheet) {
          setFunctionsFeedbackRequest((request) => request + 1);
        } else if (isAnglesAssignment && anglesWorksheet) {
          setAnglesFeedbackRequest((request) => request + 1);
        } else if (isProbabilityAssignment && probabilityWorksheet) {
          setProbabilityFeedbackRequest((request) => request + 1);
        } else if (isScaleAssignment && scaleWorksheet) {
          setScaleFeedbackRequest((request) => request + 1);
        } else if (isSequencesAssignment && sequencesWorksheet) {
          setSequencesFeedbackRequest((request) => request + 1);
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch (e: unknown) {
        if (isPermissionDenied(e)) setErr(t("errors.permissionDenied"));
        else {
          const m = (e as { message?: unknown })?.message;
          setErr(typeof m === "string" ? m : t("errors.submitFailed"));
        }
        setSubmitted(false);
        setSubmissionId(null);
      } finally {
        setSubmitting(false);
      }
    },
    [
      spaceId,
      assignmentId,
      uid,
      participantId,
      roomClosed,
      submitted,
      sid,
      editingSubmissionId,
      t,
      isLockedByTeacher,
      isGeometryAssignment,
      geometryWorksheet,
      isFractionAssignment,
      fractionWorksheet,
      isArithmeticAssignment,
      arithmeticWorksheet,
      isLengthAssignment,
      lengthWorksheet,
      isEquationAssignment,
      isPercentageAssignment,
      equationWorksheet,
      percentageWorksheet,
      isAlgebraAssignment,
      isPowersAssignment,
      isFactorizationAssignment,
      isPlaceValueAssignment,
      isWordProblemsAssignment,
      isVolumeAssignment,
      isPythagorasAssignment,
      isSequencesAssignment,
      isOrderOperationsAssignment,
      isFunctionsAssignment,
      isAnglesAssignment,
      isProbabilityAssignment,
      isScaleAssignment,
      isCoordinatesAssignment,
      isStatisticsAssignment,
      isClockAssignment,
      isNumberLineAssignment,
      algebraWorksheet,
      powersWorksheet,
      factorizationWorksheet,
      placeValueWorksheet,
      wordProblemsWorksheet,
      volumeWorksheet,
      pythagorasWorksheet,
      sequencesWorksheet,
      orderOperationsWorksheet,
      functionsWorksheet,

      anglesWorksheet,
      probabilityWorksheet,
      scaleWorksheet,
      coordinatesWorksheet,
      statisticsWorksheet,
      clockWorksheet,
      numberLineWorksheet,
      isComparisonAssignment,
      comparisonWorksheet,
      assignment,
      lesson,
      isAnon,
      isReadingTest,
      audioReadingEnabled,
      audioReadingSubmission,
      isPodcastWorkshop,
      podcastWorkshopConfig,
      podcastWorkshopSubmission,
      podcastWorkshopActiveRoom,
      readingTestTotalSeconds,
      readingTestSecondsLeft,
      tasksOriginal,
      grammarTasks,
    ]
  );

  if (!loading && !lesson && roomArchived && !isTeacherPreview && sourceUnavailable
    && sourceUnavailable.spaceId === spaceId && sourceUnavailable.assignmentId === assignmentId && sourceUnavailable.uid === uid) {
    return (
      <ArchivedSourceWork
        key={JSON.stringify([spaceId, assignmentId, uid, sourceUnavailable.participantId, sid])}
        scope={sourceUnavailable}
        submissionId={sid}
      />
    );
  }

  if (loading || !lesson) {
    return (
      <AssignmentPageState
        loading={loading}
        err={err}
        lessonExists={!!lesson}
        spaceId={spaceId}
        returnHref={returnHref}
        returnLabel={tContent("backToContent")}
        t={tString}
      />
    );
  }

  const showStatusCard = !!(sid || submissionId || editingSubmissionId || liveStatus);
  const effectiveStatus = normalizeStatus(liveStatus ?? (editingSubmissionId ? "draft" : sid ? "submitted" : ""));
  const lock = roomClosed || isLockedByTeacher();

  const mainTitle = String(assignment?.title ?? lesson.title ?? t("fallback.title") ?? "Oppgave").trim();
  const metaLine = [
    isGeometryAssignment || isFractionAssignment || isLengthAssignment || isAlgebraAssignment || isPowersAssignment || isFactorizationAssignment || isPlaceValueAssignment || isWordProblemsAssignment || isVolumeAssignment || isPythagorasAssignment || isSequencesAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isCoordinatesAssignment || isStatisticsAssignment || isClockAssignment || isNumberLineAssignment || isComparisonAssignment || isEquationAssignment || isPercentageAssignment ? null : assignment?.level ?? lesson.level,
    assignment?.language ?? lesson.language,
  ]
    .map((x) => String(x ?? "").trim())
    .filter(Boolean)
    .join(" · ");

  const currentStatus = normalizeStatus(liveStatus ?? "");

  const isNeedsWorkStatus = currentStatus === "needs_work";
  const isSubmittedStatus = currentStatus === "submitted";
  const isApprovedLikeStatus = currentStatus === "reviewed" || currentStatus === "approved";

  const canResubmit = isNeedsWorkStatus;

  const showDraftButton =
    !isReadingTest &&
    !isApprovedLikeStatus &&
    !isSubmittedStatus;
  const showStickyDraftButton = showDraftButton && !lock && !!uid;

  const showSubmitButton =
    !isApprovedLikeStatus &&
    (!isReadingTest || readingTestStarted) &&
    (!isSubmittedStatus || isNeedsWorkStatus);

  const podcastSubmitBlocked = isPodcastWorkshop && podcastWorkshopActiveRoom !== "final";
  const showPodcastSubmitButton =
    showSubmitButton &&
    !podcastSubmitBlocked;

  const submitLabel = submitting
    ? t("actions.saving")
    : canResubmit
      ? t("actions.resubmit")
      : isReadingTest || isGrammarTest
        ? "Send til lærer"
        : t("actions.submit");

  const submitDisabled =
    submitting ||
    lock ||
    !uid ||
    podcastSubmitBlocked ||
    (audioReadingRequired && !audioReadingSubmission?.audioDataUrl) ||
    (isReadingTest && !readingTestStarted) ||
    (isReadingTest && readingTestFinished);

  const showGeometryAutoTop =
    isGeometryAssignment &&
    !!liveGeometryAuto &&
    (
      submitted ||
      effectiveStatus === "submitted" ||
      effectiveStatus === "reviewed" ||
      effectiveStatus === "approved" ||
      effectiveStatus === "needs_work"
    );

  return (
    <main style={{ width: "100%", maxWidth: 980, margin: "0 auto", padding: "12px 6px 170px", boxSizing: "border-box" }}>
      {returnHref ? (
        <Link href={returnHref} className="mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-900 underline">
          {tContent("backToContent")}
        </Link>
      ) : null}
      {!isTeacherPreview ? <SpacePupilIdentity spaceId={spaceId} returnToContent={Boolean(returnHref)} /> : null}
      {roomClosed ? <SpaceRoomClosedNotice archived={roomArchived} /> : null}
      <AssignmentPageHeader
        mainTitle={isReadingTest ? "Lesetest" : mainTitle}
        metaLine={metaLine}
      />

      {err ? (
        <div
          role="alert"
          style={{
            marginTop: 10,
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid rgba(220,38,38,0.22)",
            background: "rgba(254,242,242,0.92)",
            color: "#991b1b",
            fontWeight: 700,
            whiteSpace: "pre-wrap",
          }}
        >
          {err}
        </div>
      ) : null}

      {translateErr ? (
        <div style={{ marginTop: 10, color: "crimson", whiteSpace: "pre-wrap" }}>{translateErr}</div>
      ) : null}

      {imageUrl && !isReadingTest && !isGrammarTest ? (
        <div
          style={{
            marginTop: 14,
            width: "100%",
            boxSizing: "border-box",
            aspectRatio: "16 / 9",
            maxHeight: isImageWriting ? 520 : undefined,
            overflow: "hidden",
            borderRadius: 14,
            border: "1px solid rgba(0,0,0,0.10)",
            background: isImageWriting ? "rgba(0,0,0,0.03)" : undefined,
          }}
        >
          <SmartImage src={imageUrl} alt={mainTitle || "Cover"} fit={isImageWriting ? "contain" : "cover"} />
        </div>
      ) : null}

      {showPreReadingPrompt && !isGrammarTest ? (
        <section
          style={{
            marginTop: 14,
            padding: isMobileView ? 10 : 14,
            borderRadius: isMobileView ? 12 : 14,
            border: "1px solid rgba(34,197,94,0.22)",
            background: "rgba(240,253,244,0.86)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: isMobileView ? 8 : 12,
              flexWrap: "wrap",
              marginBottom: isMobileView ? 8 : 10,
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 3px", fontSize: isMobileView ? 15 : 18 }}>{tString("preReading.title")}</h2>
              <p style={{ margin: 0, color: "#14532d", fontWeight: 650, lineHeight: isMobileView ? 1.35 : 1.55 }}>
                {tString("preReading.prompt")}
              </p>
            </div>

            <button
              type="button"
              onClick={onPlayPreReadingPrompt}
              disabled={ttsBusy != null}
              style={{
                border: "1px solid rgba(34,197,94,0.40)",
                borderRadius: 10,
                padding: isMobileView ? "6px 9px" : "8px 12px",
                background: "white",
                color: "#166534",
                fontWeight: 900,
                cursor: ttsBusy != null ? "not-allowed" : "pointer",
                opacity: ttsBusy != null ? 0.65 : 1,
              }}
              title={tString("preReading.playPrompt")}
              aria-label={tString("preReading.playPrompt")}
            >
              {ttsBusy === "original" ? "..." : "🔊"}
            </button>
          </div>

          <AnswerTextarea
            allowPaste={isReadingTest || isAnswerPasteAllowed(lesson?.allowAnswerPaste ?? assignment?.allowAnswerPaste)}
            value={preReadingAnswer}
            onChange={(event) => setAnswer(PRE_READING_ANSWER_KEY, event.target.value)}
            placeholder={tString("preReading.placeholder")}
            rows={2}
            readOnly={lock || submitted}
            style={{
              width: "100%",
              boxSizing: "border-box",
              resize: "vertical",
              minHeight: isMobileView ? 58 : 74,
              borderRadius: isMobileView ? 10 : 12,
              border: "1px solid rgba(22,101,52,0.22)",
              padding: isMobileView ? "8px 10px" : "10px 12px",
              background: lock || submitted ? "rgba(255,255,255,0.68)" : "white",
              color: "#0f172a",
              font: "inherit",
              lineHeight: 1.5,
            }}
          />
        </section>
      ) : null}

      {(!isReadingTest && !isGrammarTest && !isPodcastWorkshop) || liveTeacherText ? (
        <div
          style={{
            marginTop: 12,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              padding: 8,
              borderRadius: 14,
              border: "1px solid rgba(37,99,235,0.16)",
              background: "rgba(239,246,255,0.82)",
            }}
          >
            <SearchableSelect
              label={tString("translate.languageLabel")}
              value={targetLang}
              options={LANGUAGE_OPTIONS}
              onChange={changeTargetLanguage}
              placeholder={tString("translate.searchPlaceholder")}
              buttonWidth={220}
            />
          </div>

        </div>
      ) : null}

      {showStatusCard ? (
        <StudentAssignmentStatusCard
          effectiveStatus={effectiveStatus}
          liveAuto={liveAuto}
          liveGeometryAuto={liveGeometryAuto}
          liveReadingTimerResult={liveReadingTimerResult}
          liveTeacherText={liveTeacherText}
          liveTeacherUpdatedAt={liveTeacherUpdatedAt}
          liveUpdatedAt={liveUpdatedAt}
          lock={lock}
          isGeometryAssignment={isGeometryAssignment}
          showGeometryAutoTop={showGeometryAutoTop}
          geometryFeedbackRequest={geometryFeedbackRequest}
          t={tString}
          tGeometry={tGeometryAny}
          translatedTeacherText={translatedTeacherText}
          teacherFeedbackTargetLang={targetLang}
          teacherFeedbackTranslating={teacherFeedbackTranslating}
          teacherFeedbackTtsBusy={teacherFeedbackTtsBusy ?? (ttsBusy ? "teacherFeedback" : null)}
          onTranslateTeacherFeedback={onTranslateTeacherFeedback}
          onPlayTeacherFeedback={onPlayTeacherFeedback}
          onPlayTeacherFeedbackTranslation={onPlayTeacherFeedbackTranslation}
        />
      ) : null}

      <div style={{ marginTop: 18 }}>
        <MathTextSupportProvider
          key={assignmentId}
          targetLang={targetLang}
          sourceLang={algebraWorksheet?.language ?? powersWorksheet?.language ?? factorizationWorksheet?.language ?? placeValueWorksheet?.language ?? wordProblemsWorksheet?.language ?? volumeWorksheet?.language ?? pythagorasWorksheet?.language ?? sequencesWorksheet?.language ?? orderOperationsWorksheet?.language ?? functionsWorksheet?.language ?? anglesWorksheet?.language ?? probabilityWorksheet?.language ?? scaleWorksheet?.language ?? coordinatesWorksheet?.language ?? statisticsWorksheet?.language ?? clockWorksheet?.language ?? numberLineWorksheet?.language ?? equationWorksheet?.language ?? percentageWorksheet?.language ?? comparisonWorksheet?.language ?? lengthWorksheet?.language ?? geometryWorksheet?.language ?? fractionWorksheet?.language ?? arithmeticWorksheet?.language ?? lesson.language ?? "no"}
          audioBusy={ttsBusy !== null || teacherFeedbackTtsBusy !== null}
          translateText={translateOne}
          onPlay={(text, language) => { void playTTS(text, toTtsLang(language), sameMathLanguage(language, algebraWorksheet?.language ?? powersWorksheet?.language ?? factorizationWorksheet?.language ?? placeValueWorksheet?.language ?? wordProblemsWorksheet?.language ?? volumeWorksheet?.language ?? pythagorasWorksheet?.language ?? sequencesWorksheet?.language ?? orderOperationsWorksheet?.language ?? functionsWorksheet?.language ?? anglesWorksheet?.language ?? probabilityWorksheet?.language ?? scaleWorksheet?.language ?? coordinatesWorksheet?.language ?? statisticsWorksheet?.language ?? clockWorksheet?.language ?? numberLineWorksheet?.language ?? equationWorksheet?.language ?? percentageWorksheet?.language ?? comparisonWorksheet?.language ?? lengthWorksheet?.language ?? geometryWorksheet?.language ?? fractionWorksheet?.language ?? arithmeticWorksheet?.language ?? lesson.language ?? "no") ? "original" : "translation"); }}
          t={tString}
        >
        {isGrammarTest ? grammarTasks ? <GrammarTestPlayer language={typeof assignment?.language==="string"?assignment.language:"nb"} tasks={grammarTasks} answers={answers} onChange={setAnswers} disabled={lock || submitted || submitting} showResults={submitted} audioEnabled={assignment?.grammarAudioEnabled===true} audioSource={{spaceId,assignmentId}}/> : <p role="alert">Kunne ikke åpne grammatikkprøven. Be læreren dele den på nytt.</p> : null}
        {isReadingTest ? (
          <ReadingTestPlayer
            title={mainTitle}
            level={String(assignment?.level ?? lesson.level ?? "")}
            language={String(assignment?.language ?? lesson.language ?? "")}
            sourceText={sourceTextSafe}
            tasks={tasksOriginal as ReadingLessonTask[]}
            readingTestConfig={lesson.readingTestConfig ?? null}
            initialAnswers={answers}
            disabled={lock || submitted || readingTestFinished || submitting}
            submitLabel="Send til lærer"
            importantMessage="Viktig! Nedtellingen starter når du trykker på Start test. Les teksten nøye og svar på oppgavene. Timeren stopper når du trykker på Send til lærer."
            onAnswersChange={setAnswers}
            onProgressChange={syncReadingProgress}
            onSubmittedChange={setReadingTestFinished}
            onSubmit={(progress) => submitToSpace("manual", undefined, progress)}
          />
        ) : null}

        {!isReadingTest && audioReadingEnabled && (isGeometryAssignment || isFractionAssignment) ? (
          <AudioReadingStudentSection
            disabled={lock || submitted || submitting}
            required={audioReadingRequired}
            submitted={submitted}
            existing={audioReadingSubmission}
            t={tString}
            onRecordingReady={setAudioReadingSubmission}
          />
        ) : null}

        {!isReadingTest && isGeometryAssignment && geometryWorksheet ? (
          <GeometryWorksheetPracticeView
            worksheet={geometryWorksheet}
            auto={liveGeometryAuto}
            showInlineFeedback={showGeometryAutoTop}
            answersByTaskId={normalizeGeometryAnswersByTaskId(answers)}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)}
            readOnly={lock || submitted}
            t={tGeometryAny}
            tBrand={tString}
          />
        ) : null}

        {!isReadingTest && isFractionAssignment && fractionWorksheet ? (
          <FractionWorksheetView
            worksheet={fractionWorksheet}
            feedbackRequest={fractionFeedbackRequest}
            showAnswerKey={false}
            answersByTaskId={answers as Record<string, string>}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)}
            readOnly={lock || submitted}
            showIdentityFields={false}
            showAutoCheck={
              submitted ||
              ["submitted", "reviewed", "approved", "needs_work"].includes(
                normalizeStatus(liveStatus ?? "")
              )
            }
            variant="embedded"
          />
        ) : null}

        {!isReadingTest && isArithmeticAssignment && arithmeticWorksheet ? (
          <ArithmeticWorksheetStudentView
            worksheet={arithmeticWorksheet}
            answersByTaskId={answers}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)}
            readOnly={lock || submitted}
            showAutoCheck={submitted || isFinalSubmissionStatus(normalizeStatus(liveStatus ?? ""))}
            feedbackRequest={arithmeticFeedbackRequest}
          />
        ) : null}

        {!isReadingTest && isEquationAssignment && equationWorksheet ? (
          <EquationWorksheetView worksheet={equationWorksheet} answersByTaskId={answers} feedbackRequest={equationFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isPercentageAssignment && percentageWorksheet ? (
          <PercentageWorksheetView worksheet={percentageWorksheet} answersByTaskId={answers} feedbackRequest={percentageFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isAlgebraAssignment && algebraWorksheet ? (
          <AlgebraWorksheetView worksheet={algebraWorksheet} answersByTaskId={answers} feedbackRequest={algebraFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isPowersAssignment && powersWorksheet ? (
          <PowersWorksheetView worksheet={powersWorksheet} answersByTaskId={answers} feedbackRequest={powersFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isFactorizationAssignment && factorizationWorksheet ? (
          <FactorizationWorksheetView worksheet={factorizationWorksheet} answersByTaskId={answers} feedbackRequest={factorizationFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isPlaceValueAssignment && placeValueWorksheet ? (
          <PlaceValueWorksheetView worksheet={placeValueWorksheet} answersByTaskId={answers} feedbackRequest={placeValueFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isWordProblemsAssignment && wordProblemsWorksheet ? (
          <WordProblemsWorksheetView worksheet={wordProblemsWorksheet} answersByTaskId={answers} feedbackRequest={wordProblemsFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isVolumeAssignment && volumeWorksheet ? (
          <VolumeWorksheetView worksheet={volumeWorksheet} answersByTaskId={answers} feedbackRequest={volumeFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isPythagorasAssignment && pythagorasWorksheet ? (
          <PythagorasWorksheetView worksheet={pythagorasWorksheet} answersByTaskId={answers} feedbackRequest={pythagorasFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isSequencesAssignment && sequencesWorksheet ? (
          <SequencesWorksheetView worksheet={sequencesWorksheet} answersByTaskId={answers} feedbackRequest={sequencesFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isOrderOperationsAssignment && orderOperationsWorksheet ? (
          <OrderOperationsWorksheetView worksheet={orderOperationsWorksheet} answersByTaskId={answers} feedbackRequest={orderOperationsFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isFunctionsAssignment && functionsWorksheet ? (
          <FunctionsWorksheetView worksheet={functionsWorksheet} answersByTaskId={answers} feedbackRequest={functionsFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isAnglesAssignment && anglesWorksheet ? (
          <AnglesWorksheetView worksheet={anglesWorksheet} answersByTaskId={answers} feedbackRequest={anglesFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isProbabilityAssignment && probabilityWorksheet ? (
          <ProbabilityWorksheetView worksheet={probabilityWorksheet} answersByTaskId={answers} feedbackRequest={probabilityFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isScaleAssignment && scaleWorksheet ? (
          <ScaleWorksheetView worksheet={scaleWorksheet} answersByTaskId={answers} feedbackRequest={scaleFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}
        {!isReadingTest && isCoordinatesAssignment && coordinatesWorksheet ? (
          <CoordinatesWorksheetView worksheet={coordinatesWorksheet} answersByTaskId={answers} feedbackRequest={coordinatesFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isStatisticsAssignment && statisticsWorksheet ? (
          <StatisticsWorksheetView worksheet={statisticsWorksheet} answersByTaskId={answers} feedbackRequest={statisticsFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isClockAssignment && clockWorksheet ? (
          <ClockWorksheetView worksheet={clockWorksheet} answersByTaskId={answers} feedbackRequest={clockFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isNumberLineAssignment && numberLineWorksheet ? (
          <NumberLineWorksheetView worksheet={numberLineWorksheet} answersByTaskId={answers} feedbackRequest={numberLineFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isComparisonAssignment && comparisonWorksheet ? (
          <ComparisonWorksheetView worksheet={comparisonWorksheet} answersByTaskId={answers} feedbackRequest={comparisonFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isLengthAssignment && lengthWorksheet ? (
          <LengthWorksheetView worksheet={lengthWorksheet} answersByTaskId={answers} feedbackRequest={measurementFeedbackRequest}
            onAnswerChange={(taskId, value) => setAnswer(taskId, value)} readOnly={lock || submitted}
            showAutoCheck={submitted || ["submitted", "reviewed", "approved", "needs_work"].includes(normalizeStatus(liveStatus ?? ""))} />
        ) : null}

        {!isReadingTest && isPodcastWorkshop && podcastWorkshopConfig ? (
          <PodcastWorkshopStudentSection
            spaceId={spaceId}
            assignmentId={assignmentId}
            title={mainTitle}
            config={podcastWorkshopConfig}
            value={podcastWorkshopSubmission}
            disabled={lock || submitting}
            submitted={submitted}
            t={tString}
            onChange={setPodcastWorkshopSubmission}
            onRoomChange={setPodcastWorkshopActiveRoom}
          />
        ) : null}

        {!isReadingTest && !isGrammarTest &&
        !isGeometryAssignment &&
        !isFractionAssignment &&
        !isArithmeticAssignment &&
        !isLengthAssignment &&
        !isAlgebraAssignment && !isPowersAssignment && !isFactorizationAssignment && !isPlaceValueAssignment && !isWordProblemsAssignment && !isVolumeAssignment && !isPythagorasAssignment && !isSequencesAssignment && !isOrderOperationsAssignment && !isFunctionsAssignment && !isAnglesAssignment && !isProbabilityAssignment && !isScaleAssignment && !isCoordinatesAssignment &&
        !isStatisticsAssignment &&
        !isClockAssignment &&
        !isNumberLineAssignment &&
        !isComparisonAssignment &&
        !isEquationAssignment &&
        !isPercentageAssignment &&
        !isPodcastWorkshop ? (
          <StandardAssignmentSection
            learningPosterAttachments={lesson?.learningPosterAttachments ?? assignment?.learningPosterAttachments}
            allowAnswerPaste={isAnswerPasteAllowed(lesson?.allowAnswerPaste ?? assignment?.allowAnswerPaste)}
            lessonLanguage={String(lesson?.language ?? assignment?.language ?? "")}
            textSize={effectiveStudentTextSize}
            textSizeOptions={STUDENT_TEXT_SIZE_OPTIONS}
            onTextSizeChange={setStudentTextSize}
            sourceTextSafe={displayedSourceTextSafe}
            readingPracticeStage={readingPracticeStage}
            translatedText={translatedText}
            lessonTextSections={lessonTextSections}
            translatedSectionMap={translatedSectionMap}
            originalSegs={originalSegs}
            translationSegs={translationSegs}
            activeTextSectionKey={activeTextSectionKey}
            translating={translating}
            ttsBusy={ttsBusy}
            ttsErr={ttsErr}
            showTextTranslation={showTextTranslation}
            onToggleTextTranslation={() => setShowTextTranslation((v) => !v)}
            activeTextMode={activeTextMode}
            activeSentenceIndex={activeSentenceIndex}
            hasAudio={!!audioRef.current}
            originalLangForTTS={originalLangForTTS}
            translationLangForTTS={translationLangForTTS}
            t={tString}
            onTranslateText={onTranslateText}
            onTranslateSection={onTranslateSection}
            onPlayTTS={async (text, lang, mode) => {
              setActiveTextSectionKey(null);
              const readingPassage = mode === "original" && readingPracticeStage !== null;
              await playTTS(readingPassage ? spokenSourceText : text, lang, mode, { readingPassage });
            }}
            onPlaySectionTTS={async (key, text, lang, mode) => {
              setActiveTextSectionKey(key);
              await playTTS(text, lang, mode);
            }}
            onSeekSentence={seekToSentence}
            tasksOriginal={tasksOriginal}
            answers={answers}
            translatedTasksMap={tMap}
            autoGrade={liveAuto}
            lock={lock || submitted}
            getStableTaskId={getStableTaskId}
            isTaskTranslationVisible={isTaskTranslationVisible}
            getMcqSelectedIndex={getMcqSelectedIndex}
            isTrueSelected={isTrueSelected}
            onToggleTranslation={toggleTaskTranslation}
            onAnswer={setAnswer}
            onTranslateTask={onTranslateTask}
            showTaskTranslations={showTaskTranslations}
            onToggleTaskTranslations={() => setShowTaskTranslations((v) => !v)}
            hideTasksWhenEmpty={audioReadingEnabled}
            beforeText={
              audioReadingEnabled ? (
                <AudioReadingStudentSection
                  disabled={lock || submitted || submitting}
                  required={audioReadingRequired}
                  submitted={submitted}
                  existing={audioReadingSubmission}
                  t={tString}
                  onRecordingReady={setAudioReadingSubmission}
                />
              ) : null
            }
          />
        ) : null}
        </MathTextSupportProvider>
      </div>

      <AssignmentFooterActions
        msg={showStickyDraftButton ? null : msg}
        spaceId={spaceId}
        t={tString}
      />

      <StudentAssignmentAudioBar
        visible={showStickyDraftButton || (showPodcastSubmitButton && !isReadingTest && !lock && !!uid) || !!audioRef.current}
        audioActive={!!audioRef.current}
        playbackRate={playbackRate}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        t={tString}
        formatSeconds={formatSeconds}
        playbackRates={ASSIGNMENT_AUDIO_PLAYBACK_RATES}
        onPlaybackRateChange={setPlaybackRate}
        onPrevSentence={prevSentence}
        onNextSentence={nextSentence}
        onPause={pauseAudio}
        onResume={resumeAudio}
        onStop={stopAudio}
        onReplay={replaySentence}
        onSeek={(value) => {
          const a = audioRef.current;
          if (!a) return;
          a.currentTime = value;
        }}
        showDraftButton={showStickyDraftButton}
        draftSaving={draftSaving}
        draftDisabled={draftSaving || submitting || lock || !uid}
        onSaveDraft={() => saveDraft(true)}
        statusMessage={showStickyDraftButton ? msg : null}
        showSubmitButton={showPodcastSubmitButton && !isReadingTest && !lock && !!uid}
        submitting={submitting}
        submitLabel={submitLabel}
        submitDisabled={submitDisabled}
        footerHint={isPodcastWorkshop
          ? podcastWorkshopActiveRoom === "final"
            ? tString("podcastWorkshop.submitFooterHint")
            : tString("podcastWorkshop.draftFooterHint")
          : undefined}
        onSubmit={() => submitToSpace("manual")}
      />
    </main>
  );
}

function normalizeTextSize(value: unknown): TextSize {
  if (value === "large" || value === "xlarge") return value;
  return "normal";
}
