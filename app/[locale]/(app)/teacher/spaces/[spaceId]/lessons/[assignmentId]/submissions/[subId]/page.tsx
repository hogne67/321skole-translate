// app\[locale]\(app)\teacher\spaces\[spaceId]\lessons\[assignmentId]\submissions\[subId]\page.tsx
"use client";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";
import { isSpaceTeachingMember } from "@/lib/security/spaceAccess";

import { podcastFeedbackUpdate } from "@/lib/submissions/status";
import { readSubmissionParticipantId, useRoomSubmissionNames } from "@/lib/submissions/useRoomSubmissionNames";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import { db } from "@/lib/firebase";
import {
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import SpaceRoomClosedNotice from "@/components/SpaceRoomClosedNotice";
import { useSpaceRoomState } from "@/lib/useSpaceRoomClosed";
import { useUserProfile } from "@/lib/useUserProfile";
import { useUsage } from "@/lib/useUsage";
import { getBucketLimitFromProfile } from "@/lib/featureAccess";
import { useLocale, useTranslations } from "next-intl";
import { authedPost } from "@/lib/authedPost";
import type { GeometryAnswersByTaskId } from "@/lib/math/geometry/submissionTypes";
import StatusPill from "@/components/teacher/submissions/StatusPill";
import type {
  AiResp,
  AssignmentDoc,
  Lesson,
  ReviewStatus,
  SourceType,
  SubmissionDoc,
} from "@/lib/submissions/types";
import {
  formatDuration,
  formatMaybeDate,
  getAutoEntry,
  getErrorInfo,
  getStableTaskId,
  readAiFeedbackText,
  readRole,
  readStatus,
  readStatusDefaultNeedsWork,
  readTeacherFeedbackText,
  renderValue,
  safeTasksArray,
} from "@/lib/submissions/helpers";
import AiFeedbackPanel from "@/components/teacher/submissions/AiFeedbackPanel";
import { readEffectiveSpaceAiPolicy } from "@/lib/security/spaceAiPolicy.client";
import TeacherFeedbackPanel from "@/components/teacher/submissions/TeacherFeedbackPanel";
import StandardSubmissionView from "@/components/teacher/submissions/StandardSubmissionView";
import GrammarTestPlayer from "@/components/assessments/GrammarTestPlayer";
import "@/components/assessments/grammarTests.css";
import { gradeGrammar,parseGrammarTasks } from "@/lib/grammarTests/types";
import PodcastWorkshopSubmissionView from "@/components/teacher/submissions/PodcastWorkshopSubmissionView";
import GeometrySubmissionView from "@/components/teacher/submissions/GeometrySubmissionView";
import FractionWorksheetView from "@/components/generators/math/fractions/FractionWorksheetView";
import ArithmeticWorksheetStudentView from "@/components/generators/math/arithmetic/ArithmeticWorksheetStudentView";
import LengthWorksheetView from "@/components/generators/math/length/LengthWorksheetView";
import PercentageWorksheetView from "@/components/generators/math/percentage/PercentageWorksheetView";
import EquationWorksheetView from "@/components/generators/math/equations/EquationWorksheetView";
import { sanitizePercentageWorksheet } from "@/lib/math/percentage/worksheet";
import { sanitizeEquationWorksheet } from "@/lib/math/equations/worksheet";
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
import StatisticsWorksheetView from "@/components/generators/math/statistics/StatisticsWorksheetView";
import { sanitizeStatisticsWorksheet } from "@/lib/math/statistics/worksheet";
import ClockWorksheetView from "@/components/generators/math/clock/ClockWorksheetView";
import { sanitizeClockWorksheet } from "@/lib/math/clock/worksheet";
import NumberLineWorksheetView from "@/components/generators/math/number-line/NumberLineWorksheetView";
import { sanitizeNumberLineWorksheet } from "@/lib/math/number-line/worksheet";
import ComparisonWorksheetView from "@/components/generators/math/comparison/ComparisonWorksheetView";
import { sanitizeComparisonWorksheet } from "@/lib/math/comparison/worksheet";
import { sanitizeLengthWorksheet } from "@/lib/math/length/worksheet";
import {
  assignmentSnapshotToLesson,
  hasAssignmentSnapshotContent,
  isMathWorksheet,
  isFractionWorksheet,
  isArithmeticWorksheet,
  isReadingTestLesson,
  readAnswerMap,
  readAuth,
  readAutoGrade,
  readGeometryAuto,
  readReadingTestMeta,
  requireDb,
} from "@/lib/submissions/readers";
import { countReadingTestWords } from "@/lib/readingTests/readingSignals";
import {
  deleteStudentAudioAsset,
  readStudentAudioAsset,
  resolveStudentAudioForPlayback,
  type StudentAudioAsset,
} from "@/lib/audio/studentAudio";
import {
  createPodcastWorkshopFeedback,
  isPodcastWorkshopType,
  readPodcastWorkshopFeedback,
  readPodcastWorkshopConfig,
  readPodcastWorkshopSubmission,
  type PodcastWorkshopFeedback,
  type PodcastWorkshopRoomFeedback,
  type PodcastWorkshopRoomKey,
} from "@/lib/podcastWorkshop";

function scoreTextClass(percent: number | null | undefined) {
  if (percent == null) return "text-slate-950";
  if (percent === 100) return "text-green-700";
  if (percent >= 60) return "text-yellow-700";
  return "text-red-700";
}

function isRawSubmissionKey(value: string, key: string) {
  return value === key || value === `submission.${key}`;
}

function safeSubmissionT(
  t: (key: string, values?: Record<string, unknown>) => string,
  key: string,
  fallback: string,
  values?: Record<string, unknown>
) {
  const value = t(key, values);
  return isRawSubmissionKey(value, key) ? fallback : value;
}

function withLocale(locale: string, href: string): string {
  if (/^https?:\/\//i.test(href)) return href;
  if (!href.startsWith("/")) return href;

  const seg = href.split("/")[1];
  if (seg === "en" || seg === "no" || seg === "nb") return href;

  if (href === "/") return `/${locale}`;
  return `/${locale}${href}`;
}

function formatLevelLabel(value: unknown) {
  const raw = String(value ?? "").trim();
  const labels: Record<string, string> = {
    grade_1_2: "1.–2. trinn",
    grade_3_4: "3.–4. trinn",
    grade_5_7: "5.–7. trinn",
    grade_8_10: "8.–10. trinn",
  };

  return labels[raw] ?? raw;
}

function StudentAudioReadingPanel({
  audioReading,
  canDelete,
  deleting,
  deleteMsg,
  onDelete,
  t,
}: {
  audioReading: unknown;
  canDelete: boolean;
  deleting: boolean;
  deleteMsg: string | null;
  onDelete: () => void;
  t: (key: string, values?: Record<string, unknown>) => string;
}) {
  const [audio, setAudio] = useState<StudentAudioAsset | null>(null);

  useEffect(() => {
    let alive = true;

    void resolveStudentAudioForPlayback(
      readStudentAudioAsset(audioReading, "audio_reading")
    )
      .catch(() => null)
      .then((nextAudio) => {
        if (alive) setAudio(nextAudio);
      });

    return () => {
      alive = false;
    };
  }, [audioReading]);

  if (!audio) return null;

  return (
    <div className="box-border w-full min-w-0 max-w-full rounded-2xl border border-emerald-200 bg-emerald-50 p-3 shadow-sm sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div>
            <div className="text-sm font-black text-emerald-950">
              {t("studentView.audioReadingTitle")}
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-900">
              {t("studentView.audioReadingHint")}
            </div>
          </div>
          {canDelete ? (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="mt-2 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting ? t("studentView.audioDeleteDeleting") : t("studentView.audioDeleteButton")}
            </button>
          ) : null}
        </div>
        <div className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-black text-emerald-950">
          {formatDuration(audio.durationSeconds)}
        </div>
      </div>
      {audio.audioDataUrl ? (
        <audio controls src={audio.audioDataUrl} className="w-full" />
      ) : null}
      {deleteMsg ? (
        <div className="mt-2 text-xs font-semibold text-emerald-950">
          {deleteMsg}
        </div>
      ) : null}
    </div>
  );
}

async function safeCopyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    //
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function TeacherSubmissionPage() {
  return (
    <AuthGate>
      <Inner />
    </AuthGate>
  );
}

function Inner() {
  const locale = useLocale();
  const t = useTranslations("submission");
  const tAny = t as unknown as (
    key: string,
    values?: Record<string, unknown>
  ) => string;
  const tCommon = useTranslations("common");
  const tGeometry = useTranslations("mathGeometry");
  const tBrand = useTranslations("brandLogo");

  const tGeometryAny = tGeometry as unknown as (
    key: string,
    values?: Record<string, unknown>
  ) => string;

  const tBrandAny = tBrand as unknown as (
    key: string,
    values?: Record<string, unknown>
  ) => string;

  const params = useParams();

  const rawSpaceId = (params as Record<string, string | string[] | undefined>)[
    "spaceId"
  ];
  const rawAssignmentId = (params as Record<
    string,
    string | string[] | undefined
  >)["assignmentId"];
  const rawSubId = (params as Record<string, string | string[] | undefined>)[
    "subId"
  ];

  const spaceId = Array.isArray(rawSpaceId) ? rawSpaceId[0] : rawSpaceId;
  const assignmentId = Array.isArray(rawAssignmentId)
    ? rawAssignmentId[0]
    : rawAssignmentId;
  const subId = Array.isArray(rawSubId) ? rawSubId[0] : rawSubId;

  const hasParams = Boolean(spaceId && assignmentId && subId);

  const { user, profile, loading: profileLoading } = useUserProfile();

  const role = useMemo(() => readRole(profile), [profile]);
  const isGlobalTeacherLike = role === "teacher" || role === "creator" || role === "admin";
  const [canTeachHere, setCanTeachHere] = useState(false);
  const [lessonAiPolicy, setLessonAiPolicy] = useState<{ spaceId: string; uid: string; disabled: boolean; schoolDisabled: boolean } | null>(null);
  const currentLessonAiPolicy =
    lessonAiPolicy && lessonAiPolicy.spaceId === spaceId && lessonAiPolicy.uid === user?.uid ? lessonAiPolicy : null;
  const { archived } = useSpaceRoomState(spaceId, user?.uid);
  const canOperate = !archived && Boolean(user?.uid) && (isGlobalTeacherLike || canTeachHere);

  const {
    usage,
    loading: usageLoading,
    reload: reloadUsage,
  } = useUsage(user?.uid);

  const profileRecord =
    profile && typeof profile === "object" && !Array.isArray(profile)
      ? (profile as Record<string, unknown>)
      : null;

  const billing =
    profileRecord?.billing &&
      typeof profileRecord.billing === "object" &&
      !Array.isArray(profileRecord.billing)
      ? (profileRecord.billing as { plan?: string | null; status?: string | null })
      : null;

  const aiFeedbackUsed =
    typeof usage.ai_feedback === "number" && Number.isFinite(usage.ai_feedback)
      ? usage.ai_feedback
      : 0;

  const aiFeedbackLimit = getBucketLimitFromProfile({
    role,
    plan: typeof profileRecord?.plan === "string" ? profileRecord.plan : null,
    billing,
    partnerAccess: profileRecord?.partnerAccess === true,
    partnerStatus: typeof profileRecord?.partnerStatus === "string" ? profileRecord.partnerStatus : null,
    schoolId: typeof profileRecord?.schoolId === "string" ? profileRecord.schoolId : null,
    schoolRole: typeof profileRecord?.schoolRole === "string" ? profileRecord.schoolRole : null,
    schoolStatus:
      typeof profileRecord?.schoolStatus === "string" ? profileRecord.schoolStatus : null,
    bucket: "ai_feedback",
  });

  const aiFeedbackRemaining = Math.max(0, aiFeedbackLimit - aiFeedbackUsed);

  const [sub, setSub] = useState<SubmissionDoc | null>(null);
  const [assignment, setAssignment] = useState<AssignmentDoc | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);

  const findRoomName = useRoomSubmissionNames(spaceId, user?.uid);

  const [loading, setLoading] = useState(true);
  const [loadingLesson, setLoadingLesson] = useState(true);

  const [text, setText] = useState("");
  const [status, setStatus] = useState<ReviewStatus>("needs_work");
  const [initialStatus, setInitialStatus] =
    useState<ReviewStatus>("needs_work");

  const [aiText, setAiText] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSaving, setAiSaving] = useState(false);
  const [aiMsg, setAiMsg] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [podcastFeedbackSaving, setPodcastFeedbackSaving] = useState(false);
  const [podcastFeedbackMsg, setPodcastFeedbackMsg] = useState<string | null>(null);
  const [podcastWorkshopFeedback, setPodcastWorkshopFeedback] =
    useState<PodcastWorkshopFeedback>(() => createPodcastWorkshopFeedback());
  const [deletingAudio, setDeletingAudio] = useState(false);
  const [audioDeleteMsg, setAudioDeleteMsg] = useState<string | null>(null);

  const nestedRef = useMemo(
    () =>
      hasParams
        ? doc(
          db,
          "spaces",
          spaceId!,
          "lessons",
          assignmentId!,
          "submissions",
          subId!
        )
        : null,
    [hasParams, spaceId, assignmentId, subId]
  );

  const indexRef = useMemo(
    () => (hasParams ? doc(db, "spaceSubmissions", subId!) : null),
    [hasParams, subId]
  );

  const assignmentRef = useMemo(
    () =>
      hasParams ? doc(db, "spaces", spaceId!, "lessons", assignmentId!) : null,
    [hasParams, spaceId, assignmentId]
  );

  useEffect(() => {
    if (!spaceId || !user?.uid) {
      setCanTeachHere(false);
      return;
    }

    let alive = true;

    (async () => {
      try {
        const spaceSnap = await getDoc(doc(db, "spaces", spaceId));
        if (!alive) return;

        const spaceData = spaceSnap.exists()
          ? spaceSnap.data()
          : null;

        if (getSpaceOwnerUid(spaceData) === user.uid) {
          setCanTeachHere(true);
          return;
        }

        const memberSnap = await getDoc(doc(db, "spaceMembers", `${spaceId}_${user.uid}`));
        if (!alive) return;

        if (!memberSnap.exists()) {
          setCanTeachHere(false);
          return;
        }

        const member = memberSnap.data() as {
          archived?: unknown;
          active?: unknown;
          status?: unknown;
          role?: unknown;
          staffRole?: unknown;
        };

        setCanTeachHere(isSpaceTeachingMember(member));
      } catch {
        if (alive) setCanTeachHere(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [spaceId, user?.uid]);

  useEffect(() => {
    const uid = user?.uid;
    if (!spaceId || !uid || !user) return;
    let active = true;
    let roomExists = false;
    const refreshPolicy = () => {
      if (!roomExists) return;
      void readEffectiveSpaceAiPolicy(spaceId, user).then((policy) => {
        if (active) setLessonAiPolicy({
          spaceId, uid, disabled: policy.lessonFeedbackDisabled, schoolDisabled: policy.school.lessonFeedbackDisabled,
        });
      }).catch(() => { if (active) setLessonAiPolicy(null); });
    };
    const unsubscribe = onSnapshot(doc(db, "spaces", spaceId), (snap) => {
      roomExists = snap.exists();
      if (roomExists) refreshPolicy();
      else setLessonAiPolicy(null);
    }, () => setLessonAiPolicy(null));
    window.addEventListener("focus", refreshPolicy);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", refreshPolicy);
    };
  }, [spaceId, user]);

  const geometryWorksheet = useMemo(() => {
    return isMathWorksheet(lesson?.mathWorksheet) ? lesson.mathWorksheet : null;
  }, [lesson?.mathWorksheet]);

  const fractionWorksheet = useMemo(() => {
    if (isFractionWorksheet(lesson?.fractionWorksheet)) {
      return lesson.fractionWorksheet;
    }

    const mathType = String(lesson?.mathType ?? "").trim().toLowerCase();
    const contentType = String(lesson?.contentType ?? "").trim().toLowerCase();

    if (
      (mathType === "fractions" || contentType === "fraction_worksheet") &&
      isFractionWorksheet(lesson?.mathWorksheet)
    ) {
      return lesson.mathWorksheet;
    }

    return null;
  }, [
    lesson?.fractionWorksheet,
    lesson?.mathWorksheet,
    lesson?.mathType,
    lesson?.contentType,
  ]);

  const arithmeticWorksheet = useMemo(() => {
    if (isArithmeticWorksheet(lesson?.arithmeticWorksheet)) {
      return lesson.arithmeticWorksheet;
    }

    const mathType = String(lesson?.mathType ?? "").trim().toLowerCase();
    const contentType = String(lesson?.contentType ?? "").trim().toLowerCase();

    if (
      (mathType === "arithmetic" || contentType === "arithmetic_worksheet") &&
      isArithmeticWorksheet(lesson?.mathWorksheet)
    ) {
      return lesson.mathWorksheet;
    }

    if (isArithmeticWorksheet(sub?.arithmeticWorksheet)) {
      return sub.arithmeticWorksheet;
    }

    return null;
  }, [
    lesson?.arithmeticWorksheet,
    lesson?.mathWorksheet,
    lesson?.mathType,
    lesson?.contentType,
    sub?.arithmeticWorksheet,
  ]);

  const equationWorksheet = useMemo(() => sanitizeEquationWorksheet(lesson?.mathWorksheet) ?? sanitizeEquationWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const percentageWorksheet = useMemo(() => sanitizePercentageWorksheet(lesson?.mathWorksheet) ?? sanitizePercentageWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const isEquationAssignment = !!equationWorksheet || assignment?.contentType === "equations_worksheet";
  const isPercentageAssignment = !!percentageWorksheet || assignment?.contentType === "percentage_worksheet";

  const algebraWorksheet = useMemo(() => sanitizeAlgebraWorksheet(lesson?.mathWorksheet) ?? sanitizeAlgebraWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);

  const powersWorksheet = useMemo(() => sanitizePowersWorksheet(lesson?.mathWorksheet) ?? sanitizePowersWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);

  const factorizationWorksheet = useMemo(() => sanitizeFactorizationWorksheet(lesson?.mathWorksheet) ?? sanitizeFactorizationWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const placeValueWorksheet = useMemo(() => sanitizePlaceValueWorksheet(lesson?.mathWorksheet) ?? sanitizePlaceValueWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const wordProblemsWorksheet = useMemo(() => sanitizeWordProblemsWorksheet(lesson?.mathWorksheet) ?? sanitizeWordProblemsWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const volumeWorksheet = useMemo(() => sanitizeVolumeWorksheet(lesson?.mathWorksheet) ?? sanitizeVolumeWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const pythagorasWorksheet = useMemo(() => sanitizePythagorasWorksheet(lesson?.mathWorksheet) ?? sanitizePythagorasWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const sequencesWorksheet = useMemo(() => sanitizeSequencesWorksheet(lesson?.mathWorksheet) ?? sanitizeSequencesWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const orderOperationsWorksheet = useMemo(() => sanitizeOrderOperationsWorksheet(lesson?.mathWorksheet) ?? sanitizeOrderOperationsWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const functionsWorksheet = useMemo(() => sanitizeFunctionsWorksheet(lesson?.mathWorksheet) ?? sanitizeFunctionsWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const anglesWorksheet = useMemo(() => sanitizeAnglesWorksheet(lesson?.mathWorksheet) ?? sanitizeAnglesWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const probabilityWorksheet = useMemo(() => sanitizeProbabilityWorksheet(lesson?.mathWorksheet) ?? sanitizeProbabilityWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const scaleWorksheet = useMemo(() => sanitizeScaleWorksheet(lesson?.mathWorksheet) ?? sanitizeScaleWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const coordinatesWorksheet = useMemo(() => sanitizeCoordinatesWorksheet(lesson?.mathWorksheet) ?? sanitizeCoordinatesWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const isAlgebraAssignment = !!algebraWorksheet || assignment?.contentType === "algebra_worksheet";
  const isPowersAssignment = !!powersWorksheet || assignment?.contentType === "powers_worksheet";
  const isFactorizationAssignment = !!factorizationWorksheet || assignment?.contentType === "factorization_worksheet";
  const isPlaceValueAssignment = !!placeValueWorksheet || assignment?.contentType === "place_value_worksheet";
  const isWordProblemsAssignment = !!wordProblemsWorksheet || assignment?.contentType === "word_problems_worksheet";
  const isVolumeAssignment = !!volumeWorksheet || assignment?.contentType === "volume_worksheet";
  const isPythagorasAssignment = !!pythagorasWorksheet || assignment?.contentType === "pythagoras_worksheet";
  const isSequencesAssignment = !!sequencesWorksheet || assignment?.contentType === "sequences_worksheet";
  const isOrderOperationsAssignment = !!orderOperationsWorksheet || assignment?.contentType === "order_operations_worksheet";
  const isFunctionsAssignment = !!functionsWorksheet || assignment?.contentType === "functions_worksheet";
  const isAnglesAssignment = !!anglesWorksheet || assignment?.contentType === "angles_worksheet";
  const isProbabilityAssignment = !!probabilityWorksheet || assignment?.contentType === "probability_worksheet";
  const isScaleAssignment = !!scaleWorksheet || assignment?.contentType === "scale_worksheet";
  const isCoordinatesAssignment = !!coordinatesWorksheet || assignment?.contentType === "coordinates_worksheet";
  const statisticsWorksheet = useMemo(() => sanitizeStatisticsWorksheet(lesson?.mathWorksheet) ?? sanitizeStatisticsWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const isStatisticsAssignment = !!statisticsWorksheet || assignment?.contentType === "statistics_worksheet";
  const clockWorksheet = useMemo(() => sanitizeClockWorksheet(lesson?.mathWorksheet) ?? sanitizeClockWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const isClockAssignment = !!clockWorksheet || assignment?.contentType === "clock_worksheet";
  const numberLineWorksheet = useMemo(() => sanitizeNumberLineWorksheet(lesson?.mathWorksheet) ?? sanitizeNumberLineWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const isNumberLineAssignment = !!numberLineWorksheet || assignment?.contentType === "number_line_worksheet";

  const comparisonWorksheet = useMemo(() => sanitizeComparisonWorksheet(lesson?.mathWorksheet) ?? sanitizeComparisonWorksheet(sub?.mathWorksheet), [lesson?.mathWorksheet, sub?.mathWorksheet]);
  const isComparisonAssignment = !!comparisonWorksheet || assignment?.contentType === "comparison_worksheet";

  const lengthWorksheet = useMemo(() => {
    return sanitizeLengthWorksheet(lesson?.measurementWorksheet) ?? sanitizeLengthWorksheet(lesson?.lengthWorksheet) ?? sanitizeLengthWorksheet(lesson?.mathWorksheet) ?? sanitizeLengthWorksheet(sub?.measurementWorksheet) ?? sanitizeLengthWorksheet(sub?.lengthWorksheet);
  }, [lesson?.measurementWorksheet, lesson?.lengthWorksheet, lesson?.mathWorksheet, sub?.measurementWorksheet, sub?.lengthWorksheet]);
  const isLengthAssignment = !!lengthWorksheet || assignment?.contentType === "length_worksheet" || assignment?.contentType === "measurement_worksheet";

  const isGeometryAssignment = useMemo(() => {
    const lessonType = String(lesson?.lessonType ?? "").trim().toLowerCase();
    const lessonTaskType = String(lesson?.taskType ?? "").trim().toLowerCase();
    const assignmentLessonType = String(assignment?.lessonType ?? "")
      .trim()
      .toLowerCase();
    const assignmentTaskType = String(assignment?.taskType ?? "")
      .trim()
      .toLowerCase();

    return (
      lessonType === "math_geometry" ||
      lessonTaskType === "math_geometry" ||
      assignmentLessonType === "math_geometry" ||
      assignmentTaskType === "math_geometry" ||
      !!geometryWorksheet
    );
  }, [
    lesson?.lessonType,
    lesson?.taskType,
    assignment?.lessonType,
    assignment?.taskType,
    geometryWorksheet,
  ]);

  const isFractionAssignment = useMemo(() => {
    const lessonMathType = String(lesson?.mathType ?? "").trim().toLowerCase();
    const lessonContentType = String(lesson?.contentType ?? "")
      .trim()
      .toLowerCase();

    const assignmentMathType = String(assignment?.mathType ?? "")
      .trim()
      .toLowerCase();

    const assignmentContentType = String(assignment?.contentType ?? "")
      .trim()
      .toLowerCase();

    return (
      lessonMathType === "fractions" ||
      lessonContentType === "fraction_worksheet" ||
      assignmentMathType === "fractions" ||
      assignmentContentType === "fraction_worksheet" ||
      !!fractionWorksheet
    );
  }, [
    lesson?.mathType,
    lesson?.contentType,
    assignment?.mathType,
    assignment?.contentType,
    fractionWorksheet,
  ]);

  const isArithmeticAssignment = useMemo(() => {
    const lessonType = String(lesson?.lessonType ?? "").trim().toLowerCase();
    const lessonTaskType = String(lesson?.taskType ?? "").trim().toLowerCase();
    const lessonMathType = String(lesson?.mathType ?? "").trim().toLowerCase();
    const lessonContentType = String(lesson?.contentType ?? "")
      .trim()
      .toLowerCase();

    const assignmentLessonType = String(assignment?.lessonType ?? "")
      .trim()
      .toLowerCase();
    const assignmentTaskType = String(assignment?.taskType ?? "")
      .trim()
      .toLowerCase();
    const assignmentMathType = String(assignment?.mathType ?? "")
      .trim()
      .toLowerCase();
    const assignmentContentType = String(assignment?.contentType ?? "")
      .trim()
      .toLowerCase();

    return (
      lessonType === "math_arithmetic" ||
      lessonTaskType === "math_arithmetic" ||
      lessonMathType === "arithmetic" ||
      lessonContentType === "arithmetic_worksheet" ||
      assignmentLessonType === "math_arithmetic" ||
      assignmentTaskType === "math_arithmetic" ||
      assignmentMathType === "arithmetic" ||
      assignmentContentType === "arithmetic_worksheet" ||
      !!arithmeticWorksheet
    );
  }, [
    lesson?.lessonType,
    lesson?.taskType,
    lesson?.mathType,
    lesson?.contentType,
    assignment?.lessonType,
    assignment?.taskType,
    assignment?.mathType,
    assignment?.contentType,
    arithmeticWorksheet,
  ]);

  useEffect(() => {
    if (!nestedRef) {
      setLoading(false);
      setSub(null);
      return;
    }

    setLoading(true);
    return onSnapshot(
      nestedRef,
      (snap) => {
        setLoading(false);

        if (!snap.exists()) {
          setSub(null);
          return;
        }

        const data = (snap.data() as SubmissionDoc) ?? {};
        setSub(data);

        const seededText = readTeacherFeedbackText(data);
        const seededStatus = readStatusDefaultNeedsWork(data);

        setText(seededText);
        setStatus(seededStatus);
        setInitialStatus(seededStatus);

        const seededAi = readAiFeedbackText(data);
        setAiText(seededAi);
        setPodcastWorkshopFeedback(readPodcastWorkshopFeedback(data.podcastWorkshopFeedback));
      },
      (err) => {
        setLoading(false);
        const info = getErrorInfo(err as unknown);
        console.log(
          "[TEACHER] read submission ERROR =>",
          info.code,
          info.message,
          err
        );
        setSub(null);
      }
    );
  }, [nestedRef]);

  useEffect(() => {
    if (!assignmentRef) {
      setAssignment(null);
      return;
    }

    let alive = true;

    (async () => {
      try {
        const aSnap = await getDoc(assignmentRef);
        if (!alive) return;

        setAssignment(
          aSnap.exists() ? ((aSnap.data() as AssignmentDoc) ?? {}) : null
        );
      } catch (e) {
        const info = getErrorInfo(e);
        console.log(
          "[TEACHER] read assignment ERROR =>",
          info.code,
          info.message,
          e
        );
        if (alive) setAssignment(null);
      }
    })();

    return () => {
      alive = false;
    };
  }, [assignmentRef]);

  useEffect(() => {
    let alive = true;

    (async () => {
      setLoadingLesson(true);

      try {
        if (hasAssignmentSnapshotContent(assignment)) {
          if (alive) setLesson(assignmentSnapshotToLesson(assignment!));
          return;
        }

        const srcType = (assignment?.sourceType ?? "library") as SourceType;
        const srcId = String(assignment?.sourceId ?? "").trim();

        if (!srcId) {
          if (alive) setLesson(null);
          return;
        }

        const lSnap =
          srcType === "library"
            ? await getDoc(doc(db, "published_lessons", srcId))
            : await getDoc(doc(db, "lessons", srcId));

        if (!alive) return;

        const sourceLesson = lSnap.exists()
          ? ((lSnap.data() as Lesson) ?? {})
          : null;

        if (!sourceLesson) {
          setLesson(null);
          return;
        }

        setLesson({
          title: assignment?.title ?? sourceLesson.title,
          level: assignment?.level ?? sourceLesson.level,
          topic: assignment?.topic ?? sourceLesson.topic,
          language: assignment?.language ?? sourceLesson.language,
          sourceText: assignment?.sourceText ?? sourceLesson.sourceText,
          text: assignment?.text ?? sourceLesson.text,
          tasks: assignment?.tasks ?? sourceLesson.tasks,
          coverImageUrl: assignment?.coverImageUrl ?? sourceLesson.coverImageUrl,
          status: sourceLesson.status,
          isActive: sourceLesson.isActive,
          lessonType: assignment?.lessonType ?? sourceLesson.lessonType,
          taskType: assignment?.taskType ?? sourceLesson.taskType,
          mathWorksheet:
            assignment?.mathWorksheet ?? sourceLesson.mathWorksheet ?? null,
          fractionWorksheet:
            assignment?.fractionWorksheet ??
            sourceLesson.fractionWorksheet ??
            null,
          lengthWorksheet: assignment?.lengthWorksheet ?? sourceLesson.lengthWorksheet ?? null,
          measurementWorksheet: assignment?.measurementWorksheet ?? sourceLesson.measurementWorksheet ?? null,
          mathType: assignment?.mathType ?? sourceLesson.mathType,
          contentType: assignment?.contentType ?? sourceLesson.contentType,
          podcastWorkshopConfig:
            assignment?.podcastWorkshopConfig ?? sourceLesson.podcastWorkshopConfig,
        });
      } catch (e) {
        const info = getErrorInfo(e);
        console.log(
          "[TEACHER] read lesson ERROR =>",
          info.code,
          info.message,
          e
        );
        if (alive) setLesson(null);
      } finally {
        if (alive) setLoadingLesson(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [assignment]);

  function submissionIndexBasePayload(): Record<string, unknown> {
    const currentSub = sub ?? ({} as SubmissionDoc);
    const authInfo = readAuth(currentSub);
    const storedIdentity = currentSub as Record<string, unknown>;
    return {
      spaceId: spaceId ?? null,
      assignmentId: assignmentId ?? null,
      uid: currentSub.uid || authInfo.uid || null,
      ...(typeof storedIdentity.participantId === "string" ? { participantId: storedIdentity.participantId } : {}),
      ...(typeof storedIdentity.studentUid === "string" ? { studentUid: storedIdentity.studentUid } : {}),
      isAnon: authInfo.isAnon,
      title: assignment?.title ?? lesson?.title ?? null,
      level: assignment?.level ?? lesson?.level ?? null,
      language: assignment?.language ?? lesson?.language ?? null,
    };
  }

  async function saveAiFeedbackToFirestore(textValue: string) {
    if (!canOperate) return;
    if (!nestedRef && !indexRef) return;

    setAiSaving(true);
    setAiMsg(null);

    try {
      const dbx = requireDb(db);

      const payload = {
        ...submissionIndexBasePayload(),
        aiFeedback: {
          text: textValue,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          teacherUid: user?.uid ?? null,
        },
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(dbx);
      if (nestedRef) batch.set(nestedRef, payload, { merge: true });
      if (indexRef) batch.set(indexRef, payload, { merge: true });
      await batch.commit();

      setAiMsg(t("ai.saved"));
    } catch (e: unknown) {
      const info = getErrorInfo(e);
      console.log(
        "[TEACHER] save ai feedback ERROR =>",
        info.code,
        info.message,
        e
      );
      setAiMsg(
        t("ai.saveFailed", {
          msg: info.message || t("fallback.unknownError"),
        })
      );
    } finally {
      setAiSaving(false);
      setTimeout(() => setAiMsg(null), 2200);
    }
  }

  async function deleteAudioReading() {
    if (!canOperate) return;
    if (!nestedRef && !indexRef) return;

    const asset = readStudentAudioAsset(sub?.audioReading, "audio_reading");
    if (!asset) return;

    setDeletingAudio(true);
    setAudioDeleteMsg(null);

    try {
      await deleteStudentAudioAsset(asset).catch(() => undefined);

      const dbx = requireDb(db);
      const payload = {
        ...submissionIndexBasePayload(),
        audioReading: deleteField(),
        audioReadingDeletedAt: serverTimestamp(),
        audioReadingDeletedByUid: user?.uid ?? null,
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(dbx);
      if (nestedRef) batch.set(nestedRef, payload, { merge: true });
      if (indexRef) batch.set(indexRef, payload, { merge: true });
      await batch.commit();

      setSub((current) =>
        current
          ? {
              ...current,
              audioReading: undefined,
              audioReadingDeletedByUid: user?.uid ?? null,
            }
          : current
      );
      setAudioDeleteMsg(t("studentView.audioDeleteSaved"));
    } catch (e: unknown) {
      const info = getErrorInfo(e);
      setAudioDeleteMsg(
        t("studentView.audioDeleteFailed", {
          msg: info.message || t("fallback.unknownError"),
        })
      );
    } finally {
      setDeletingAudio(false);
      setTimeout(() => setAudioDeleteMsg(null), 2500);
    }
  }

  const backLink = withLocale(
    locale,
    hasParams
      ? `/teacher/spaces/${spaceId}/lessons/${assignmentId}`
      : "/teacher/spaces"
  );

  if (!hasParams) {
    return (
      <div className="mx-auto box-border w-full max-w-6xl min-w-0 p-3 sm:p-4">
        <div className="text-sm text-slate-600">
          {t("errors.missingParams")}
        </div>
      </div>
    );
  }

  if (loading || profileLoading) {
    return (
      <div className="p-4 text-sm text-slate-600">{tCommon("loading")}</div>
    );
  }

  if (!sub) {
    return (
      <div className="mx-auto box-border w-full max-w-6xl min-w-0 p-3 sm:p-4">
        <div className="rounded-2xl border border-slate-300 bg-white p-3 shadow-sm sm:p-5">
          <h1 className="m-0 text-xl font-semibold text-slate-900">
            {t("missing.title")}
          </h1>
          <p className="mt-3 break-all text-sm text-slate-600">
            <code>
              spaces/{spaceId}/lessons/{assignmentId}/submissions/{subId}
            </code>
          </p>
          <div className="mt-4">
            <Link
              href={backLink}
              className="text-sm font-medium text-slate-700 underline underline-offset-4"
            >
              {t("actions.back")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const createdAt = formatMaybeDate(sub.createdAt);
  const authInfo = readAuth(sub);
  const memberName = findRoomName(readSubmissionParticipantId(sub), sub.uid || authInfo.uid);
  const studentName = memberName?.schoolPupil ? memberName.label : (
    (typeof sub.studentName === "string" ? sub.studentName.trim() : "") ||
    (typeof sub.studentDisplayName === "string" ? sub.studentDisplayName.trim() : "") ||
    memberName?.label
  );

  const rawStatus = readStatus(sub);
  const normalizedStatus = String(rawStatus).toLowerCase();
  const isDraft = normalizedStatus === "draft";

  const lessonTitle = lesson?.title ?? assignment?.title ?? t("fallback.task");
  const lessonLevel = lesson?.level ?? assignment?.level ?? "";
  const lessonLevelLabel = formatLevelLabel(lessonLevel);
  const sourceText = String(lesson?.sourceText ?? lesson?.text ?? "");
  const rawCover = String(lesson?.coverImageUrl ?? "").trim() || null;

  const tasksOriginal = safeTasksArray(lesson?.tasks)
    .slice()
    .sort((a, b) => (a?.order ?? 999) - (b?.order ?? 999));

  const answersMap = readAnswerMap(
    isGeometryAssignment && !isFractionAssignment
      ? sub.answersByTaskId
      : sub.answers
  );

  const isGrammarTest = (assignment?.lessonType ?? lesson?.lessonType) === "grammar_test";
  const grammarTasks = isGrammarTest ? parseGrammarTasks(assignment?.tasks ?? lesson?.tasks) : null;
  const auto = grammarTasks ? gradeGrammar(grammarTasks,answersMap) :
    isGeometryAssignment && !isFractionAssignment ? null : readAutoGrade(sub);

  const showPartialAutoCount = fractionWorksheet?.topic === "calculation" ||
    isEquationAssignment || isPercentageAssignment || isClockAssignment || isStatisticsAssignment || isCoordinatesAssignment || isWordProblemsAssignment || isPlaceValueAssignment || isFactorizationAssignment || isPowersAssignment || isAlgebraAssignment || isVolumeAssignment || isPythagorasAssignment || isSequencesAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isSequencesAssignment;

  const geometryAuto =
    isGeometryAssignment && !isFractionAssignment ? readGeometryAuto(sub) : null;

  const geometryPercent =
    geometryAuto &&
      typeof geometryAuto.percent === "number" &&
      Number.isFinite(geometryAuto.percent)
      ? geometryAuto.percent
      : null;

  const geometryCorrect =
    geometryAuto &&
      typeof geometryAuto.correct === "number" &&
      Number.isFinite(geometryAuto.correct)
      ? geometryAuto.correct
      : 0;

  const geometryPartial =
    geometryAuto &&
      typeof geometryAuto.partial === "number" &&
      Number.isFinite(geometryAuto.partial)
      ? geometryAuto.partial
      : 0;

  const geometryWrong =
    geometryAuto &&
      typeof geometryAuto.wrong === "number" &&
      Number.isFinite(geometryAuto.wrong)
      ? geometryAuto.wrong
      : 0;

  const geometryUnanswered =
    geometryAuto &&
      typeof geometryAuto.unanswered === "number" &&
      Number.isFinite(geometryAuto.unanswered)
      ? geometryAuto.unanswered
      : 0;

  const correctLabel = safeSubmissionT(tAny, "meta.correctLabel", "Correct");
  const partialLabel = safeSubmissionT(
    tAny,
    "meta.partialLabel",
    "Partially correct"
  );
  const wrongLabel = safeSubmissionT(tAny, "meta.wrongLabel", "Wrong");
  const unansweredLabel = safeSubmissionT(
    tAny,
    "meta.unansweredLabel",
    "Unanswered"
  );
  const scoreLabel = safeSubmissionT(tAny, "meta.scoreLabel", "Score");
  const noAutoScoreLabel = safeSubmissionT(
    tAny,
    "meta.noAutoScore",
    "No automatic assessment available yet."
  );
  const noGeometryAutoScoreLabel = safeSubmissionT(
    tAny,
    "meta.noGeometryAutoScore",
    "No automatic assessment available yet."
  );

  const isReadingTest = isReadingTestLesson(assignment, lesson, tasksOriginal);
  const isPodcastWorkshop =
    isPodcastWorkshopType(lesson?.lessonType) ||
    isPodcastWorkshopType(lesson?.taskType) ||
    isPodcastWorkshopType(lesson?.contentType) ||
    isPodcastWorkshopType(assignment?.lessonType) ||
    isPodcastWorkshopType(assignment?.taskType) ||
    isPodcastWorkshopType(assignment?.contentType);
  const podcastWorkshopConfig = readPodcastWorkshopConfig(
    lesson?.podcastWorkshopConfig ?? assignment?.podcastWorkshopConfig,
    sourceText
  );
  const podcastWorkshopSubmission = readPodcastWorkshopSubmission(
    sub.podcastWorkshop,
    podcastWorkshopConfig
  );
  const cover = isReadingTest ? null : rawCover;
  const readingMeta = readReadingTestMeta(sub);
  const readingTextWordCount = sourceText
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingTotalWordCount = countReadingTestWords(sourceText, tasksOriginal);
  const readingWordsPerMinute =
    readingMeta.usedSeconds != null && readingMeta.usedSeconds > 0 && readingTotalWordCount > 0
      ? Math.round(readingTotalWordCount / (readingMeta.usedSeconds / 60))
      : null;

  const readingSummaryText = isReadingTest
    ? readingMeta.timedOut === true
      ? t("readingSummary.timedOut", {
        used: formatDuration(readingMeta.usedSeconds),
        limit: formatDuration(readingMeta.limitSeconds),
      })
      : readingMeta.submittedManually === true
        ? t("readingSummary.submittedManually", {
          used: formatDuration(readingMeta.usedSeconds),
          limit: formatDuration(readingMeta.limitSeconds),
        })
        : readingMeta.usedSeconds != null || readingMeta.limitSeconds != null
          ? t("readingSummary.generic", {
            used: formatDuration(readingMeta.usedSeconds),
            limit: formatDuration(readingMeta.limitSeconds),
          })
          : ""
    : "";
  const readingDeliveryStatus = isReadingTest
    ? readingMeta.timedOut === true
      ? "Tiden gikk ut"
      : readingMeta.submittedManually === true
        ? "Sendt inn av elev"
        : "Levert"
    : "";

  const statusChanged = status !== initialStatus;
  const needsTextToChangeStatus = statusChanged && text.trim().length === 0;
  const canSave = canOperate && !saving && !needsTextToChangeStatus;

  const canGenerateAi =
    currentLessonAiPolicy?.disabled === false &&
    canOperate &&
    !aiGenerating &&
    !aiSaving &&
    !usageLoading &&
    aiFeedbackRemaining > 0;

  function updatePodcastRoomFeedback(
    room: PodcastWorkshopRoomKey,
    next: PodcastWorkshopRoomFeedback
  ) {
    setPodcastWorkshopFeedback((current) => ({
      ...current,
      rooms: {
        ...current.rooms,
        [room]: next,
      },
    }));
  }

  function updatePodcastFieldFeedback(
    fieldKey: string,
    next: PodcastWorkshopRoomFeedback
  ) {
    setPodcastWorkshopFeedback((current) => ({
      ...current,
      fields: {
        ...(current.fields ?? {}),
        [fieldKey]: next,
      },
    }));
  }

  async function savePodcastWorkshopFeedback(room?: PodcastWorkshopRoomKey) {
    if (!canOperate || !user || podcastFeedbackSaving) return;
    if (!nestedRef && !indexRef) return;

    setPodcastFeedbackSaving(true);
    setPodcastFeedbackMsg(null);

    try {
      const dbx = requireDb(db);
      const payload = {
        ...submissionIndexBasePayload(),
        ...podcastFeedbackUpdate(podcastWorkshopFeedback, room, user.uid, serverTimestamp()),
      };

      const batch = writeBatch(dbx);
      if (nestedRef) batch.set(nestedRef, payload, { merge: true });
      if (indexRef) batch.set(indexRef, payload, { merge: true });
      await batch.commit();

      setPodcastFeedbackMsg(t("podcastWorkshop.feedbackSaved"));
    } catch (e: unknown) {
      const info = getErrorInfo(e);
      setPodcastFeedbackMsg(
        t("podcastWorkshop.feedbackSaveFailed", {
          msg: info.message || t("fallback.unknownError"),
        })
      );
    } finally {
      setPodcastFeedbackSaving(false);
      setTimeout(() => setPodcastFeedbackMsg(null), 2000);
    }
  }

  return (
    <div className="mx-auto box-border w-full max-w-6xl min-w-0 space-y-3">
      {archived ? <SpaceRoomClosedNotice teaching archived /> : null}
      <div className="box-border w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-3 shadow-sm sm:p-5">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-sky-700">
              {t("titleFrom")}
            </div>

            <h1 className="mt-1 break-words text-2xl font-semibold text-slate-950">
              {studentName ||
                (authInfo.isAnon ? t("fallback.guest") : authInfo.uid || "—")}
            </h1>

            <div className="mt-4 flex flex-wrap gap-2">
              {createdAt ? (
                <div className="rounded-2xl border border-sky-200 bg-white/90 px-4 py-2 shadow-sm">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t("meta.deliveredLabel")}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-950">{createdAt}</div>
                </div>
              ) : (
                <div className="rounded-2xl border border-sky-200 bg-white/90 px-4 py-2 shadow-sm">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t("meta.deliveredLabel")}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-950">
                    {t("meta.unknown")}
                  </div>
                </div>
              )}

              {normalizedStatus === "needs_work" ||
                normalizedStatus === "reviewed" ||
                normalizedStatus === "approved" ? (
                <div className="rounded-2xl border border-emerald-200 bg-white/90 px-4 py-2 shadow-sm">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t("meta.statusLabel")}
                  </div>
                  <div className="mt-0.5">
                    <StatusPill status={rawStatus} t={(k) => t(k)} />
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex w-full min-w-0 justify-start lg:w-auto lg:justify-end">
            <Link
              href={backLink}
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 no-underline hover:bg-slate-50 sm:w-auto"
            >
              {t("actions.back")}
            </Link>
          </div>
        </div>
      </div>

      <div className="box-border w-full min-w-0 max-w-full rounded-2xl border border-blue-300 bg-blue-100 p-3 shadow-md sm:p-5">
        {isGeometryAssignment && !isFractionAssignment ? (
          geometryAuto ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  {correctLabel}
                </div>
                <div className="mt-1 text-3xl font-black sm:text-4xl text-slate-950">
                  {geometryCorrect}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  {partialLabel}
                </div>
                <div className="mt-1 text-3xl font-black sm:text-4xl text-slate-950">
                  {geometryPartial}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  {wrongLabel}
                </div>
                <div className="mt-1 text-3xl font-black sm:text-4xl text-slate-950">
                  {geometryWrong}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  {unansweredLabel}
                </div>
                <div className="mt-1 text-3xl font-black sm:text-4xl text-slate-950">
                  {geometryUnanswered}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  {scoreLabel}
                </div>
                <div className={`mt-1 text-3xl font-black sm:text-4xl ${scoreTextClass(geometryPercent)}`}>
                  {geometryPercent ?? "—"}%
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-600">
              {noGeometryAutoScoreLabel}
            </div>
          )
        ) : auto ? (
          <div className={`grid grid-cols-2 gap-3 ${showPartialAutoCount ? "sm:grid-cols-5" : "sm:grid-cols-4"}`}>
            <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {correctLabel}
              </div>
              <div className={`mt-1 font-black text-slate-950 ${isFractionAssignment || isLengthAssignment || isComparisonAssignment || isPercentageAssignment || isEquationAssignment || isNumberLineAssignment || isClockAssignment || isStatisticsAssignment || isCoordinatesAssignment || isWordProblemsAssignment || isPlaceValueAssignment || isFactorizationAssignment || isPowersAssignment || isAlgebraAssignment || isVolumeAssignment || isPythagorasAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isSequencesAssignment ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
                {auto.correctAuto}
              </div>
            </div>

            {showPartialAutoCount ? <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{partialLabel}</div>
              <div className={`mt-1 font-black text-slate-950 ${isFractionAssignment || isLengthAssignment || isComparisonAssignment || isPercentageAssignment || isEquationAssignment || isNumberLineAssignment || isClockAssignment || isStatisticsAssignment || isCoordinatesAssignment || isWordProblemsAssignment || isPlaceValueAssignment || isFactorizationAssignment || isPowersAssignment || isAlgebraAssignment || isVolumeAssignment || isPythagorasAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isSequencesAssignment ? "text-3xl sm:text-4xl" : "text-2xl"}`}>{auto.partialAuto ?? 0}</div>
            </div> : null}

            <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {wrongLabel}
              </div>
              <div className={`mt-1 font-black text-slate-950 ${isFractionAssignment || isLengthAssignment || isComparisonAssignment || isPercentageAssignment || isEquationAssignment || isNumberLineAssignment || isClockAssignment || isStatisticsAssignment || isCoordinatesAssignment || isWordProblemsAssignment || isPlaceValueAssignment || isFactorizationAssignment || isPowersAssignment || isAlgebraAssignment || isVolumeAssignment || isPythagorasAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isSequencesAssignment ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
                {auto.wrongAuto}
              </div>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {unansweredLabel}
              </div>
              <div className={`mt-1 font-black text-slate-950 ${isFractionAssignment || isLengthAssignment || isComparisonAssignment || isPercentageAssignment || isEquationAssignment || isNumberLineAssignment || isClockAssignment || isStatisticsAssignment || isCoordinatesAssignment || isWordProblemsAssignment || isPlaceValueAssignment || isFactorizationAssignment || isPowersAssignment || isAlgebraAssignment || isVolumeAssignment || isPythagorasAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isSequencesAssignment ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
                {auto.unansweredAuto}
              </div>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-white px-3 py-3 text-center shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {scoreLabel}
              </div>
              <div className={`mt-1 font-black ${isFractionAssignment || isLengthAssignment || isComparisonAssignment || isPercentageAssignment || isEquationAssignment || isNumberLineAssignment || isClockAssignment || isStatisticsAssignment || isCoordinatesAssignment || isWordProblemsAssignment || isPlaceValueAssignment || isFactorizationAssignment || isPowersAssignment || isAlgebraAssignment || isVolumeAssignment || isPythagorasAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isSequencesAssignment ? "text-3xl sm:text-4xl" : "text-2xl"} ${scoreTextClass(auto.percentAuto)}`}>
                {auto.percentAuto ?? "—"}%
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-slate-600">{noAutoScoreLabel}</div>
        )}

        {isReadingTest ? (
          <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-emerald-900">
              Lesetest
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Brukt tid
                </div>
                <div className="mt-1 text-lg font-black text-slate-950">
                  {formatDuration(readingMeta.usedSeconds)}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Tidsgrense
                </div>
                <div className="mt-1 text-lg font-black text-slate-950">
                  {formatDuration(readingMeta.limitSeconds)}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Levering
                </div>
                <div className="mt-1 text-sm font-black text-slate-950">
                  {readingDeliveryStatus}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Ord lesetekst
                </div>
                <div className="mt-1 text-lg font-black text-slate-950">
                  {readingTextWordCount}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Ord lest
                </div>
                <div className="mt-1 text-lg font-black text-slate-950">
                  {readingTotalWordCount}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-white px-3 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Ord/min
                </div>
                <div className="mt-1 text-lg font-black text-slate-950">
                  {readingWordsPerMinute ?? "—"}
                </div>
              </div>
            </div>

            {readingSummaryText ? (
              <div className="mt-2 text-xs font-medium leading-5 text-slate-700">
                {readingSummaryText}
              </div>
            ) : null}
          </div>
        ) : null}

        {isDraft ? (
          <div className="mt-2 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900">
            {t("draft.notice")}
          </div>
        ) : null}
      </div>

      {!canOperate && !archived && (
        <div className="box-border w-full min-w-0 max-w-full rounded-2xl border border-slate-300 bg-white p-3 text-sm text-slate-700 shadow-sm sm:p-4">
          {t("notice.noTeacherRights")}
        </div>
      )}

      <div className="submissionGrid">
        <div className="box-border min-w-0 rounded-2xl border border-slate-300 bg-white p-3 shadow-md sm:p-5">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="text-base font-semibold text-slate-900">
                {t("studentView.title")}
              </div>
              {loadingLesson ? (
                <div className="mt-1 text-sm text-slate-600">
                  {t("studentView.loadingLesson")}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-4 grid gap-4">
            {isGeometryAssignment || isFractionAssignment || isArithmeticAssignment || isLengthAssignment || isAlgebraAssignment || isPowersAssignment || isFactorizationAssignment || isPlaceValueAssignment || isWordProblemsAssignment || isVolumeAssignment || isPythagorasAssignment || isSequencesAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isCoordinatesAssignment || isStatisticsAssignment || isClockAssignment || isNumberLineAssignment || isComparisonAssignment || isEquationAssignment || isPercentageAssignment ? (
              <div className="grid gap-1">
                <div className="break-words text-lg font-semibold text-slate-900">
                  {lessonTitle}
                </div>
                {lessonLevelLabel && !isGeometryAssignment && !isFractionAssignment ? (
                  <div className="text-sm text-slate-600">
                    {t("studentView.level", { v: lessonLevelLabel })}
                  </div>
                ) : null}
              </div>
            ) : null}

            {isPodcastWorkshop && podcastWorkshopConfig ? (
              <PodcastWorkshopSubmissionView
                title={lessonTitle}
                level={lessonLevelLabel}
                config={podcastWorkshopConfig}
                submission={podcastWorkshopSubmission}
                feedback={podcastWorkshopFeedback}
                canOperate={canOperate}
                saving={podcastFeedbackSaving}
                saveMsg={podcastFeedbackMsg}
                onFeedbackChange={updatePodcastRoomFeedback}
                onFieldFeedbackChange={updatePodcastFieldFeedback}
                onSaveFeedback={savePodcastWorkshopFeedback}
                t={tAny}
              />
            ) : null}

            {isGrammarTest ? <div><h2 className="text-lg font-semibold">{lessonTitle}</h2><p>Lydstøtte i prøven: {assignment?.grammarAudioEnabled===true?"På":"Av"}</p>{grammarTasks ? <GrammarTestPlayer language={typeof assignment?.language==="string"?assignment.language:"nb"} tasks={grammarTasks} answers={answersMap} disabled showResults audioEnabled={assignment?.grammarAudioEnabled===true} audioSource={spaceId&&assignmentId?{spaceId,assignmentId}:undefined}/> : <p role="alert">Kunne ikke lese oppgavene i denne prøven.</p>}</div> : null}
            {!isGrammarTest && !isGeometryAssignment && !isFractionAssignment && !isArithmeticAssignment && !isLengthAssignment && !isAlgebraAssignment && !isPowersAssignment && !isFactorizationAssignment && !isPlaceValueAssignment && !isWordProblemsAssignment && !isVolumeAssignment && !isPythagorasAssignment && !isSequencesAssignment && !isOrderOperationsAssignment && !isFunctionsAssignment && !isAnglesAssignment && !isProbabilityAssignment && !isScaleAssignment && !isCoordinatesAssignment && !isStatisticsAssignment && !isClockAssignment && !isNumberLineAssignment && !isComparisonAssignment && !isEquationAssignment && !isPercentageAssignment && !isPodcastWorkshop ? (
              <StandardSubmissionView
                lessonTitle={lessonTitle}
                lessonLevel={lessonLevelLabel}
                cover={cover}
                sourceText={sourceText}
                tasksOriginal={tasksOriginal}
                answersMap={answersMap}
                auto={auto}
                t={tAny}
                getStableTaskId={getStableTaskId}
                getAutoEntry={getAutoEntry}
                renderValue={renderValue}
              />
            ) : null}

            {isGeometryAssignment || isFractionAssignment || isArithmeticAssignment || isLengthAssignment || isAlgebraAssignment || isPowersAssignment || isFactorizationAssignment || isPlaceValueAssignment || isWordProblemsAssignment || isVolumeAssignment || isPythagorasAssignment || isSequencesAssignment || isOrderOperationsAssignment || isFunctionsAssignment || isAnglesAssignment || isProbabilityAssignment || isScaleAssignment || isCoordinatesAssignment || isStatisticsAssignment || isClockAssignment || isNumberLineAssignment || isComparisonAssignment || isEquationAssignment || isPercentageAssignment ? (
              <div>
                <div className="mb-3 text-base font-semibold text-slate-900">
                  {isGeometryAssignment
                    ? t("studentView.geometryTitle")
                    : t("studentView.tasksTitle")}
                </div>

                {isFractionAssignment && fractionWorksheet ? (
                  <FractionWorksheetView
                    worksheet={fractionWorksheet}
                    showSummary={false}
                    tBrand={tBrandAny}
                    showIdentityFields={false}
                    answersByTaskId={answersMap as Record<string, string>}
                    readOnly={true}
                    showAutoCheck={true}
                    variant="embedded"
                  />
                ) : isGeometryAssignment && geometryWorksheet ? (
                  <GeometrySubmissionView
                    worksheet={geometryWorksheet}
                    answersMap={answersMap as GeometryAnswersByTaskId}
                    auto={geometryAuto}
                    tGeometry={tGeometryAny}
                    tBrand={tBrandAny}
                  />
                ) : isEquationAssignment && equationWorksheet ? (
                  <EquationWorksheetView worksheet={equationWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isPercentageAssignment && percentageWorksheet ? (
                  <PercentageWorksheetView worksheet={percentageWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isAlgebraAssignment && algebraWorksheet ? (
                  <AlgebraWorksheetView worksheet={algebraWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
            ) : isPowersAssignment && powersWorksheet ? (
                  <PowersWorksheetView worksheet={powersWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
            ) : isFactorizationAssignment && factorizationWorksheet ? (
                  <FactorizationWorksheetView worksheet={factorizationWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isPlaceValueAssignment && placeValueWorksheet ? (
                  <PlaceValueWorksheetView worksheet={placeValueWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isWordProblemsAssignment && wordProblemsWorksheet ? (
                  <WordProblemsWorksheetView worksheet={wordProblemsWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isVolumeAssignment && volumeWorksheet ? (
                  <VolumeWorksheetView worksheet={volumeWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isPythagorasAssignment && pythagorasWorksheet ? (
                  <PythagorasWorksheetView worksheet={pythagorasWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isSequencesAssignment && sequencesWorksheet ? (
                  <SequencesWorksheetView worksheet={sequencesWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isOrderOperationsAssignment && orderOperationsWorksheet ? (
                  <OrderOperationsWorksheetView worksheet={orderOperationsWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isFunctionsAssignment && functionsWorksheet ? (
                  <FunctionsWorksheetView worksheet={functionsWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isAnglesAssignment && anglesWorksheet ? (
                  <AnglesWorksheetView worksheet={anglesWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
) : isProbabilityAssignment && probabilityWorksheet ? (
                  <ProbabilityWorksheetView worksheet={probabilityWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isScaleAssignment && scaleWorksheet ? (
                  <ScaleWorksheetView worksheet={scaleWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isCoordinatesAssignment && coordinatesWorksheet ? (
                  <CoordinatesWorksheetView worksheet={coordinatesWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isStatisticsAssignment && statisticsWorksheet ? (
                  <StatisticsWorksheetView worksheet={statisticsWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isClockAssignment && clockWorksheet ? (
                  <ClockWorksheetView worksheet={clockWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isNumberLineAssignment && numberLineWorksheet ? (
                  <NumberLineWorksheetView worksheet={numberLineWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isComparisonAssignment && comparisonWorksheet ? (
                  <ComparisonWorksheetView worksheet={comparisonWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isLengthAssignment && lengthWorksheet ? (
                  <LengthWorksheetView worksheet={lengthWorksheet} answersByTaskId={answersMap} readOnly showAutoCheck showSummary={false} />
                ) : isArithmeticAssignment && arithmeticWorksheet ? (
                  <ArithmeticWorksheetStudentView
                    worksheet={arithmeticWorksheet}
                    answersByTaskId={answersMap}
                    readOnly={true}
                    showAutoCheck
                    showSummary={false}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="rightCol">
          {currentLessonAiPolicy?.disabled && (
            <div className="rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-700 shadow-md" role="status">
              {t(currentLessonAiPolicy.schoolDisabled ? "ai.disabledBySchool" : "ai.disabledForSpace")}
            </div>
          )}
          {currentLessonAiPolicy?.disabled === false && <AiFeedbackPanel
            aiText={aiText}
            setAiText={setAiText}
            aiGenerating={aiGenerating}
            aiSaving={aiSaving}
            aiMsg={aiMsg}
            canOperate={canOperate}
            canGenerateAi={canGenerateAi}
            aiFeedbackUsed={aiFeedbackUsed}
            aiFeedbackLimit={aiFeedbackLimit}
            aiFeedbackRemaining={aiFeedbackRemaining}
            usageLoading={usageLoading}
            onGenerate={async () => {
              if (!canGenerateAi) return;
              setAiGenerating(true);
              setAiMsg(null);

              try {
                const data = await authedPost<AiResp>(
                  "/api/teacher/ai-feedback",
                  {
                    spaceId,
                    assignmentId,
                    subId,
                    locale,
                  }
                );

                const newText = data.text || "";
                setAiText(newText);

                if (!data.skipped) {
                  await saveAiFeedbackToFirestore(newText);
                  setAiMsg(t("ai.generated"));
                } else {
                  setAiMsg(newText);
                }

                await reloadUsage();
              } catch (e: unknown) {
                const info = getErrorInfo(e);

                console.log(
                  "[TEACHER] generate ai feedback ERROR =>",
                  info.code,
                  info.message,
                  e
                );

                setAiMsg(
                  t("ai.generateFailed", {
                    msg: info.message || t("fallback.unknownError"),
                  })
                );
              } finally {
                setAiGenerating(false);
                setTimeout(() => setAiMsg(null), 2500);
              }
            }}
            onSave={() => {
              void saveAiFeedbackToFirestore(aiText);
            }}
            onCopy={async () => {
              const ok = await safeCopyToClipboard(aiText);
              setAiMsg(ok ? t("ai.copied") : t("ai.copyFailed"));
              setTimeout(() => setAiMsg(null), 1500);
            }}
            onInsert={() => {
              const chunk = aiText.trim();
              if (!chunk) return;

              setText((prev) => {
                const p = prev.trim();
                if (!p) return chunk;
                return `${p}\n\n${chunk}`;
              });

              setAiMsg(t("ai.inserted"));
              setTimeout(() => setAiMsg(null), 1500);
            }}
            t={tAny}
          />}

          <StudentAudioReadingPanel
            audioReading={sub.audioReading}
            canDelete={canOperate}
            deleting={deletingAudio}
            deleteMsg={audioDeleteMsg}
            onDelete={deleteAudioReading}
            t={tAny}
          />

          <TeacherFeedbackPanel
            text={text}
            setText={setText}
            status={status}
            setStatus={setStatus}
            readingSummaryText={readingSummaryText}
            needsTextToChangeStatus={needsTextToChangeStatus}
            canOperate={canOperate}
            canSave={canSave}
            saving={saving}
            saveMsg={saveMsg}
            onSave={async () => {
              setSaving(true);
              setSaveMsg(null);

              try {
                const dbx = requireDb(db);

                const payload = {
                  ...submissionIndexBasePayload(),
                  status,
                  teacherFeedback: {
                    text,
                    updatedAt: serverTimestamp(),
                    teacherUid: user?.uid ?? null,
                  },
                  updatedAt: serverTimestamp(),
                };

                const batch = writeBatch(dbx);
                if (nestedRef) batch.set(nestedRef, payload, { merge: true });
                if (indexRef) batch.set(indexRef, payload, { merge: true });
                await batch.commit();

                await authedPost("/api/notifications/teacher-feedback", {
                  spaceId,
                  assignmentId,
                  subId,
                  locale,
                });

                setInitialStatus(status);
                setSaveMsg(t("feedback.saved"));
              } catch (e: unknown) {
                const info = getErrorInfo(e);

                console.log(
                  "[TEACHER] save feedback ERROR =>",
                  info.code,
                  info.message,
                  e
                );

                setSaveMsg(
                  t("feedback.saveFailed", {
                    msg: info.message || t("fallback.unknownError"),
                  })
                );
              } finally {
                setSaving(false);
                setTimeout(() => setSaveMsg(null), 2000);
              }
            }}
            t={tAny}
          />
        </div>
      </div>

      <style jsx>{`
        .submissionGrid {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: 16px;
          align-items: start;
        }

        .rightCol {
          display: grid;
          gap: 16px;
          min-width: 0;
        }

        @media (max-width: 980px) {
          .submissionGrid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>
    </div>
  );
}
