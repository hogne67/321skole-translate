// app\[locale]\(app)\content\ContentClient.tsx
"use client";

import { mathEditorHref } from "@/lib/math/editor";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import QRCode from "qrcode";

import { db } from "@/lib/firebase";
import { useUserProfile } from "@/lib/useUserProfile";
import { getStudentAccessMode } from "@/lib/studentAccessMode";
import { loadMyContent, type ContentItem as FeedItem } from "@/lib/contentFeed";
import { listTours } from "@/lib/explore/cloudTours.client";
import type { TourSummary } from "@/lib/explore/cloudTours";
import TourContentCard from "@/components/explore/TourContentCard";
import { outdoorCopy } from "@/components/explore/outdoorCopy";
import { exploreCopy } from "@/components/explore/copy";
import { canPublishQuizToLibrary, quizSourceAllowsOpenSharing } from "@/lib/quizPublishing";
import StudentContentAssignments from "@/components/StudentContentAssignments";
import { fetchPosterContentItems } from "@/lib/learningPosters/contentClient";
import LearningPosterContentCard from "@/components/learning-posters/LearningPosterContentCard";
import ActionMenu, { type ActionItem } from "@/components/ActionMenu";
import { authedPost } from "@/lib/authedPost";
import { useLocale, useTranslations } from "next-intl";
import { getOrigin } from "@/lib/url";
import { getTextTypeLabel, normalizeTextTypeKey } from "@/lib/textTypes";
import { getListeningCopy } from "@/lib/listeningTests/copy";
import { listeningEditHref } from "@/lib/listeningTests/persistence";
import { grammarEditHref } from "@/lib/grammarTests/types";
import { Mic } from "lucide-react";
import { isSpaceOpenForSharing, PARENT_SPACE_NOT_AVAILABLE_MESSAGE, SPACE_NOT_OPEN_MESSAGE } from "@/lib/spaceSharing";

type ContentItem = FeedItem | {
  type: "tour"; id: string; title: string; updatedAt: Date; status?: string; meta: string[]; summary: TourSummary;
};
type LessonStatus = "draft" | "published";
type FilterType = "all" | "library" | "math" | "lesson" | "writing" | "poster" | "tour" | "submission" | "space";
type SharePreset = "example1" | "example2" | "example3" | "example4" | "example5" | "example6";
type ShareTone = "short" | "professional" | "friendly";

type AssignmentDoc = {
  title?: string;
  status?: string;
  archived?: boolean;
  updatedAt?: unknown;
  level?: string;
  language?: string;
  [k: string]: unknown;
};

type ParentSpaceSubmissionDoc = {
  uid?: string;
  status?: string;
  aiFeedback?: string | null;
  auto?: {
    score?: number;
    maxScore?: number;
    correctCount?: number;
    totalAutoGraded?: number;
  };
  [k: string]: unknown;
};

type ParentSpaceMeta = {
  lessonCount: number;
  submittedCount: number;
  draftCount: number;
  aiFeedbackCount: number;
  reviewCount: number;
  activeLessonTitle: string | null;
  activeSubmissionStatus: string | null;
};

type LooseT = (key: string, values?: Record<string, unknown>) => string;

function fmtDate(d: Date | null | undefined, locale: string) {
  if (!d) return "";
  try {
    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "nb-NO", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "";
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function safeString(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}


function authorNameFromItem(it: ContentItem): string | null {
  return safeString((it as { authorName?: unknown }).authorName) || null;
}

function buildParentSubmissionId(spaceId: string, assignmentId: string, uid: string) {
  return `${spaceId}_${assignmentId}_${uid}`;
}

function StatusPill({
  label,
  variant,
}: {
  label: string;
  variant: "green" | "red" | "gray" | "amber";
}) {
  const dot =
    variant === "green"
      ? "bg-green-500"
      : variant === "red"
        ? "bg-red-500"
        : variant === "amber"
          ? "bg-amber-500"
          : "bg-zinc-400";

  const ring =
    variant === "green"
      ? "border-green-200 bg-green-50 text-green-800"
      : variant === "red"
        ? "border-red-200 bg-red-50 text-red-800"
        : variant === "amber"
          ? "border-amber-200 bg-amber-50 text-amber-900"
          : "border-zinc-200 bg-zinc-50 text-zinc-800";

  return (
    <span
      className={[
        "inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border px-3 py-1",
        "text-xs font-extrabold",
        "whitespace-normal break-words",
        ring,
      ].join(" ")}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
      <span className="min-w-0 break-words">{label}</span>
    </span>
  );
}

function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={[
        "inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 py-2 text-sm font-extrabold",
        "bg-white text-slate-800 hover:bg-zinc-50 active:bg-zinc-100",
        "disabled:cursor-not-allowed disabled:opacity-50",
        props.className || "",
      ].join(" ")}
    />
  );
}

function DangerButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <PrimaryButton
      {...props}
      className={[
        "border-red-200 text-red-700 hover:bg-red-50 active:bg-red-100",
        props.className || "",
      ].join(" ")}
    />
  );
}

function SuccessButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <PrimaryButton
      {...props}
      className={[
        "border-green-200 text-green-800 hover:bg-green-50 active:bg-green-100",
        props.className || "",
      ].join(" ")}
    />
  );
}

function GhostLink(props: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      className={[
        "inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 py-2 text-sm font-extrabold",
        "bg-white text-slate-800 hover:bg-zinc-50 active:bg-zinc-100",
        props.className || "",
      ].join(" ")}
    />
  );
}

function lastIdBits(id?: string) {
  if (!id) return "";
  return id.length > 6 ? id.slice(-4) : id;
}

function lessonTitleFromMeta(meta?: string[]) {
  if (!meta?.length) return "";
  const m = meta.find((x) => typeof x === "string" && x.startsWith("Lesson: "));
  return m ? m.replace("Lesson: ", "").trim() : "";
}

function getDeletedAt(it: ContentItem): Date | null {
  const anyIt = it as unknown as { deletedAt?: Date | null };
  return anyIt.deletedAt ?? null;
}

function isDeletedItem(it: ContentItem): boolean {
  return !!getDeletedAt(it);
}

function isReadingTestLesson(it: ContentItem) {
  return it.type === "lesson" && (it.meta ?? []).includes("reading_test");
}

function isListeningTestLesson(it: ContentItem) {
  return it.type === "lesson" && (it.lessonType === "listening_test" || (it.meta ?? []).includes("listening_test"));
}
function isGrammarTestLesson(it: ContentItem) {
  return it.type === "lesson" && (it.lessonType === "grammar_test" || (it.meta ?? []).includes("grammar_test"));
}

function isImageWritingLesson(it: ContentItem) {
  return it.type === "lesson" && normalizedLessonSignals(it).includes("image_writing");
}

function isWritingContentItem(it: ContentItem) {
  return it.type === "writingActivity" || isImageWritingLesson(it);
}

function isQuizLesson(it: ContentItem) {
  return it.type === "lesson" && normalizedLessonSignals(it).includes("quiz");
}

function isAudioReadingLesson(it: ContentItem) {
  return it.type === "lesson" && normalizedLessonSignals(it).includes("audio_reading");
}

function isPodcastWorkshopLesson(it: ContentItem) {
  return it.type === "lesson" && normalizedLessonSignals(it).includes("podcast_workshop");
}

function usesSpaceSharingStatus(it: ContentItem) {
  return it.type === "writingActivity" || isPodcastWorkshopLesson(it) || isImageWritingLesson(it);
}

function isImportedQuizLesson(it: ContentItem) {
  if (!isQuizLesson(it)) return false;
  const lesson = it as Extract<ContentItem, { type: "lesson" }> & {
    source?: unknown;
    sourcePublishedQuizId?: unknown;
  };
  return (
    lesson.source === "321quiz-library" ||
    (typeof lesson.sourcePublishedQuizId === "string" && lesson.sourcePublishedQuizId.trim().length > 0)
  );
}

function isLibraryLessonCopy(it: ContentItem) {
  if (it.type !== "lesson") return false;
  const lesson = it as Extract<ContentItem, { type: "lesson" }> & {
    source?: unknown;
    sourcePublishedQuizId?: unknown;
  };

  return (
    lesson.source === "321quiz-library" ||
    lesson.source === "library" ||
    (typeof lesson.sourcePublishedQuizId === "string" && lesson.sourcePublishedQuizId.trim().length > 0)
  );
}

function newBoardSessionId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizedMetaSet(it: ContentItem) {
  return new Set((it.meta ?? []).map((m) => String(m).trim().toLowerCase()).filter(Boolean));
}

function normalizedLessonSignals(it: ContentItem) {
  if (it.type !== "lesson") return [];

  const lesson = it as Extract<ContentItem, { type: "lesson" }>;
  const extra = lesson as Extract<ContentItem, { type: "lesson" }> & {
    mathType?: unknown;
    contentType?: unknown;
  };

  return [lesson.lessonType, lesson.textType, lesson.texttype, extra.mathType, extra.contentType]
    .map((v) => (typeof v === "string" ? v.trim().toLowerCase() : ""))
    .filter(Boolean);
}

function isMathContent(it: ContentItem) {
  const meta = normalizedMetaSet(it);
  const lessonSignals = normalizedLessonSignals(it);

  const exactMathTags = new Set([
    "math",
    "math_worksheet",
    "math_geometry",
    "math-generator",
    "math_generator",
    "geometry",
    "geometry_worksheet",
    "arithmetic",
    "arithmetic_worksheet",
    "math_arithmetic",
    "algebra",
    "fractions",
    "fraction_worksheet",
    "percent",
    "equations",
    "measurement",
  ]);

  for (const tag of meta) {
    if (exactMathTags.has(tag)) return true;
  }

  for (const signal of lessonSignals) {
    if (exactMathTags.has(signal)) return true;
  }

  return false;
}

function isMathArchiveItem(it: ContentItem) {
  return it.type === "lesson" && isMathContent(it);
}

function getMathSubtype(it: ContentItem): string | null {
  const meta = normalizedMetaSet(it);
  const lessonSignals = normalizedLessonSignals(it);
  const all = new Set<string>([...meta, ...lessonSignals]);

  if (all.has("geometry") || all.has("geometry_worksheet") || all.has("math_geometry")) return "geometry";
  if (all.has("arithmetic") || all.has("arithmetic_worksheet") || all.has("math_arithmetic")) return "arithmetic";
  if (all.has("algebra")) return "algebra";
  if (all.has("fractions") || all.has("fraction_worksheet")) return "fractions";
  if (all.has("percent")) return "percentage";
  if (all.has("equations") || all.has("equations_worksheet") || all.has("math_equations")) return "equations";
  if (all.has("measurement")) return "measurement";
  if (all.has("percentage") || all.has("percentage_worksheet")) return "percentage";
  if (all.has("algebra") || all.has("algebra_worksheet") || all.has("math_algebra")) return "algebra";
  if (all.has("powers") || all.has("powers_worksheet") || all.has("math_powers")) return "powers";
  if (all.has("factorization") || all.has("factorization_worksheet") || all.has("math_factorization")) return "factorization";
  if (all.has("place_value") || all.has("place_value_worksheet") || all.has("math_place_value")) return "place_value";
  if (all.has("word_problems") || all.has("word_problems_worksheet") || all.has("math_word_problems")) return "word_problems";
  if (all.has("volume") || all.has("volume_worksheet") || all.has("math_volume")) return "volume";
  if (all.has("pythagoras") || all.has("pythagoras_worksheet") || all.has("math_pythagoras")) return "pythagoras";
  if (all.has("sequences") || all.has("sequences_worksheet") || all.has("math_sequences")) return "sequences";
  if (all.has("order_operations") || all.has("order_operations_worksheet") || all.has("math_order_operations")) return "order_operations";
  if (all.has("functions") || all.has("functions_worksheet") || all.has("math_functions")) return "functions";
  if (all.has("angles") || all.has("angles_worksheet") || all.has("math_angles")) return "angles";
  if (all.has("probability") || all.has("probability_worksheet") || all.has("math_probability")) return "probability";
  if (all.has("scale") || all.has("scale_worksheet") || all.has("math_scale")) return "scale";
  if (all.has("coordinates") || all.has("coordinates_worksheet") || all.has("math_coordinates")) return "coordinates";
  if (all.has("statistics") || all.has("statistics_worksheet") || all.has("math_statistics")) return "statistics";
  if (all.has("clock") || all.has("clock_worksheet") || all.has("math_clock")) return "clock";
  if (all.has("number_line") || all.has("number_line_worksheet") || all.has("math_number_line")) return "number_line";
  if (all.has("comparison") || all.has("comparison_worksheet")) return "comparison";
  if (
    all.has("math") ||
    all.has("math_worksheet") ||
    all.has("math-generator") ||
    all.has("math_generator")
  ) {
    return "math";
  }

  return null;
}

type LoadMyContentArgs = {
  db: typeof db;
  uid: string | null;
  isAnon: boolean;
  mode: "student" | "teacher" | "creator" | "parent";
  locale: string;
  includeSpaceContent: boolean;
};

export default function ContentClient() {
  const viewer = useUserProfile();
  const t = useTranslations("content");
  if (viewer.loading) {
    return <p role="status" className="mx-auto max-w-5xl px-4 text-sm text-slate-600">{t("states.loadingContent")}</p>;
  }

  const sessionKey = viewer.user ? `${viewer.user.uid}:${viewer.user.isAnonymous}` : "signed-out";
  return <ContentView key={sessionKey} viewer={viewer} />;
}

function ContentView({ viewer }: { viewer: ReturnType<typeof useUserProfile> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile } = viewer;

  const isAnon = !!user?.isAnonymous;
  const uid = user?.uid ?? null;

  type AppRole = "student" | "teacher" | "parent" | "admin" | "creator";
  const role: AppRole = isAnon ? "student" : (profile?.role as AppRole) || "student";
  const isTeacher = role === "teacher" || role === "admin";
  const isActivePartner =
    !isAnon &&
    profile?.partnerAccess === true &&
    String(profile?.partnerStatus ?? "").toLowerCase() === "active";
  const isCreator = role === "creator";
  const isParent = role === "parent";
  const isStudent = role === "student";
  const usesSchoolAccount = (typeof profile?.schoolId === "string" && !!profile.schoolId.trim() && profile.schoolStatus === "active")
    || user?.providerData.some((provider) => provider.providerId === "oidc.feide") === true;
  const hasOwnWork = !isStudent || (
    !!user && profile?.role === "student" && profile.disabled !== true && !usesSchoolAccount
    && getStudentAccessMode(profile, { isAnonymous: isAnon }) === "self_study"
  );
  const canUsePublishActions = isTeacher || isActivePartner;
  const canPublishOwnQuiz = !isAnon && canPublishQuizToLibrary(profile);

  const contentMode = isParent ? "parent" : isTeacher ? "teacher" : isCreator ? "creator" : "student";
  const isTeacherApproved = canUsePublishActions;

  const t = useTranslations("content");
  const tLoose = t as unknown as LooseT;
  const locale = useLocale();
  const tFamily = useTranslations("parentSpaceDetail");

  const [items, setItems] = useState<ContentItem[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const refreshSequence = useRef(0);
  const invalidateRefresh = useCallback(() => { refreshSequence.current++; }, []);

  const [busyByKey, setBusyByKey] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const familyRoomId = isParent ? searchParams.get("familyRoom") : null;
  const requestedFilter = searchParams.get("filter");
  const initialFilter = familyRoomId ? "lesson" : requestedFilter === "writing" || requestedFilter === "poster" || (requestedFilter === "tour" && role === "teacher") ? requestedFilter : "all";
  const [filter, setFilter] = useState<FilterType>(initialFilter);
  const [showDeleted, setShowDeleted] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareTitle, setShareTitle] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const [pickSpaceOpen, setPickSpaceOpen] = useState(false);
  const [pickSpaceQuery, setPickSpaceQuery] = useState("");
  const [pickSpaceVisibleCount, setPickSpaceVisibleCount] = useState(8);
  const [pickLesson, setPickLesson] = useState<{
    lessonId: string;
    title: string;
    sourceType: "myContent" | "library";
    sourceId: string;
    mode?: "space" | "board" | "writing";
    audioReadingEnabled?: boolean;
    audioReadingRequired?: boolean;
  } | null>(null);
  const [publishConfirm, setPublishConfirm] = useState<{ lessonId: string; title: string; quiz: boolean } | null>(null);
  const [publishSigned, setPublishSigned] = useState(false);

  const [parentSpaceMeta, setParentSpaceMeta] = useState<Record<string, ParentSpaceMeta>>({});
  const [sharedSpaceNamesByItemKey, setSharedSpaceNamesByItemKey] = useState<Record<string, string[]>>({});

  const mySpaces = useMemo(() => items.filter((x) => x.type === "space"), [items]);
  const familyRoom = familyRoomId ? mySpaces.find((space) => space.id === familyRoomId && space.canShareContent) : undefined;
  const selectedFamilyRoomId = pickLesson?.mode !== "board" && pickLesson?.mode !== "writing" ? familyRoomId : null;
  const shareableSpaces = useMemo(() => mySpaces.filter((space) => space.canShareContent
    && (!selectedFamilyRoomId || space.id === selectedFamilyRoomId)
    && (pickLesson?.mode !== "writing" || space.ownerUid === uid)), [mySpaces, selectedFamilyRoomId, pickLesson?.mode, uid]);
  const shareActionLabel = isParent ? tFamily("actions.addAssignment") : t("actions.shareToSpace");
  const filteredPickSpaces = useMemo(() => {
    const needle = pickSpaceQuery.trim().toLowerCase();
    if (!needle) return shareableSpaces;
    return shareableSpaces.filter((space) => {
      const haystack = [space.title, ...(space.meta ?? [])].join(" ").toLowerCase();
      return haystack.includes(needle);
    });
  }, [shareableSpaces, pickSpaceQuery]);
  const visiblePickSpaces = filteredPickSpaces.slice(0, pickSpaceVisibleCount);

  const safeMsg = useCallback((key: string, fallback: string, values?: Record<string, unknown>) => {
    try {
      return tLoose(key, values);
    } catch {
      return fallback;
    }
  }, [tLoose]);

  function getSharePresetText(preset: SharePreset) {
    return safeMsg(`share.examples.${preset}.text`, "");
  }

  function setBusy(key: string, v: boolean) {
    setBusyByKey((m) => ({ ...m, [key]: v }));
  }

  function publishErrorMessage(error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (/EMAIL_VERIFICATION_REQUIRED|Verify your email/i.test(message)) {
      return safeMsg(
        "errors.emailVerificationRequired",
        "E-posten er ikke bekreftet i innloggingen ennå. Logg ut og inn igjen, eller oppdater siden og prøv på nytt."
      );
    }
    if (/FACT_CHECK_REQUIRED|Extra fact check is required|fact check/i.test(message)) {
      return safeMsg(
        "errors.factCheckRequired",
        "Åpne redigeringssiden, kjør faktasjekk og vurder merknadene. Korriger tekst, oppgaver og fasit ved behov, og bekreft gjennomgangen før publisering."
      );
    }
    return message || t("errors.publishFailed");
  }

  function stripLeadingLocale(path: string) {
    const m = path.match(/^\/([a-z]{2})(\/|$)/i);
    if (!m) return path;
    return path.replace(/^\/[a-z]{2}(?=\/|$)/i, "");
  }

  function normalizeInternalHref(href: string) {
    if (/^https?:\/\//i.test(href)) return href;
    if (!href.startsWith("/")) href = `/${href}`;
    const noLocale = stripLeadingLocale(href);
    return `/${locale}${noLocale}`;
  }

  function readingTestPlayHref(lessonId: string) {
    return `/${locale}/student/lesson/${lessonId}`;
  }

  function lessonOpenHref(it: Extract<ContentItem, { type: "lesson" }>) {
    if (isGrammarTestLesson(it)) return grammarEditHref(locale,it.id);
    if (isListeningTestLesson(it)) return listeningEditHref(locale, it.id);
    if (isPodcastWorkshopLesson(it)) {
      return `/${locale}/tools/podcast-workshop?activityId=${encodeURIComponent(it.id)}`;
    }
    if (isAudioReadingLesson(it)) {
      return `/${locale}/tools/audio-reading?activityId=${encodeURIComponent(it.id)}`;
    }
    if (isReadingTestLesson(it)) {
      return readingTestPlayHref(it.activePublishedId || it.id);
    }
    const mathSubtype = getMathSubtype(it);
    if (mathSubtype === "algebra" || mathSubtype === "powers" || mathSubtype === "factorization" || mathSubtype === "place_value" || mathSubtype === "word_problems" || mathSubtype === "volume" || mathSubtype === "pythagoras" || mathSubtype === "sequences" || mathSubtype === "order_operations" || mathSubtype === "functions" || mathSubtype === "angles" || mathSubtype === "probability" || mathSubtype === "scale" || mathSubtype === "coordinates" || mathSubtype === "statistics" || mathSubtype === "clock" || mathSubtype === "number_line" || mathSubtype === "measurement" || mathSubtype === "comparison" || mathSubtype === "percentage" || mathSubtype === "equations") {
      return `/${locale}/producer/math/${it.id}/preview`;
    }
    if (mathSubtype === "geometry") {
      return `/${locale}/producer/math/${it.id}/preview`;
    }
    if (mathSubtype === "arithmetic") {
      return `/${locale}/producer/math/${it.id}/preview`;
    }
    if (mathSubtype === "fractions") {
      return `/${locale}/producer/math/${it.id}/print`;
    }
    const pid = it.activePublishedId || it.id;
    return `/${locale}/student/lesson/${pid}`;
  }

  function lessonEditHref(it: Extract<ContentItem, { type: "lesson" }>) {
    if (isGrammarTestLesson(it)) return grammarEditHref(locale,it.id);
    if (isListeningTestLesson(it)) return listeningEditHref(locale, it.id);
    if (isPodcastWorkshopLesson(it)) {
      return `/${locale}/tools/podcast-workshop?activityId=${encodeURIComponent(it.id)}`;
    }
    if (isAudioReadingLesson(it)) {
      return `/${locale}/tools/audio-reading?activityId=${encodeURIComponent(it.id)}`;
    }
    if (isReadingTestLesson(it)) {
      return `/${locale}/producer/reading-tests/${it.id}`;
    }
    if (isQuizLesson(it)) {
      return `/${locale}/producer/quiz/${it.id}`;
    }
    if (isImageWritingLesson(it)) {
      return `/${locale}/producer/image-writing?edit=${it.id}`;
    }
    const subtype = getMathSubtype(it);
    if (subtype && subtype !== "math") return mathEditorHref(locale, it.id, subtype, it.source);
    return `/${locale}/producer/${it.id}`;
  }

  function spaceBoardHref(spaceId: string) {
    if (role === "teacher") return `/${locale}/teacher/spaces/${spaceId}/board`;
    return `/${locale}/student/spaces/${spaceId}/board`;
  }

  function itemOpenHref(it: ContentItem) {
    switch (it.type) {
      case "lesson":
        return lessonOpenHref(it);
      case "writingActivity":
        return `/${locale}/producer/text/new?edit=${encodeURIComponent(it.id)}`;
      case "submission":
        return normalizeInternalHref(it.href);
      case "space":
        if (role === "teacher") return `/${locale}/teacher/spaces/${it.id}`;
        if (role === "parent") return `/${locale}/parent/spaces/${it.id}`;
        return `/${locale}/student/spaces/${it.id}`;
      default: {
        const anyIt = it as unknown as { href?: string };
        return normalizeInternalHref(anyIt.href || `/${locale}/content`);
      }
    }
  }

  function isLibraryPractice(it: ContentItem) {
    return it.type === "submission" && (it.meta ?? []).includes("practice");
  }

  function isTeacherSpaceSubmission(it: ContentItem) {
    if (it.type !== "submission") return false;
    const s = it as Extract<ContentItem, { type: "submission" }>;
    return !!s.spaceId || (s.meta ?? []).some((m) => typeof m === "string" && m.startsWith("space:"));
  }

  function mathSubtypeLabel(subtype: string | null) {
    if (!subtype) return null;
    return t(`math.subtypes.${subtype}`);
  }

  const cardTypeLabel = useCallback((it: ContentItem): string => {
    if (it.type === "space") return safeMsg("cardTypes.space", "Space");
    if (it.type === "tour") return outdoorCopy(locale).builder;
    if (it.type === "learningPoster") return t("cardTypes.learningPoster");
    if (it.type === "writingActivity") return safeMsg("cardTypes.writingActivity", "Skriveaktivitet");

    if (it.type === "submission") {
      if (isLibraryPractice(it)) return safeMsg("cardTypes.fromLibrary", "Fra bibliotek");
      if (isTeacherSpaceSubmission(it)) return safeMsg("cardTypes.spaceSubmission", "Innsendt til space");
      return safeMsg("cardTypes.submission", "Innsendt oppgave");
    }

    if (it.type === "lesson") {
      if (isLibraryLessonCopy(it)) return safeMsg("cardTypes.fromLibrary", "Fra bibliotek");
      if (isMathContent(it)) return safeMsg("cardTypes.mathWorksheet", "Matteoppgave");
      if (isReadingTestLesson(it)) return safeMsg("cardTypes.readingTest", "Lesetest");
    if (isListeningTestLesson(it)) return getListeningCopy(locale).studentTitle;
    if (isGrammarTestLesson(it)) return "Grammatikk og rettskriving";
      if (isQuizLesson(it)) return safeMsg("cardTypes.quiz", "Quiz");
      if (isAudioReadingLesson(it)) return safeMsg("cardTypes.audioReading", "Lydlesing");
      if (isPodcastWorkshopLesson(it)) return safeMsg("cardTypes.podcastWorkshop", "Podcastverksted");
      if (isImageWritingLesson(it)) return "Skriveoppgave med bilde";
      return safeMsg("cardTypes.ownGenerated", "Egen generert");
    }

    return safeMsg("cardTypes.content", "Innhold");
  }, [safeMsg, t, locale]);

  function parentChildProgressLabel(status: string | null) {
    const s = String(status ?? "").trim().toLowerCase();

    if (s === "submitted" || s === "reviewed" || s === "approved") {
      return t("parentSpace.progress.completed");
    }

    if (s === "draft" || s === "needs_work") {
      return t("parentSpace.progress.started");
    }

    return t("parentSpace.progress.notStarted");
  }

  function parentChildProgressVariant(status: string | null): "green" | "amber" | "gray" {
    const s = String(status ?? "").trim().toLowerCase();

    if (s === "submitted" || s === "reviewed" || s === "approved") return "green";
    if (s === "draft" || s === "needs_work") return "amber";
    return "gray";
  }

  const titleForCard = useCallback(
    (it: ContentItem) => {
      const raw = (it.title || "").trim();
      if (raw && raw.toLowerCase() !== "untitled") return raw;

      if (it.type === "submission") {
        const s = it as Extract<ContentItem, { type: "submission" }>;
        const lt = lessonTitleFromMeta(s.meta);
        if (lt) return t("titles.submissionWithLesson", { lessonTitle: lt });
        if (s.lessonId) return t("titles.submissionWithId", { id: lastIdBits(s.lessonId) });
        return t("titles.submission");
      }

      if (it.type === "space") return t("titles.space");
      if (it.type === "writingActivity") return safeMsg("titles.writingActivity", "Skriveaktivitet");
      return t("titles.lesson");
    },
    [safeMsg, t]
  );

  function buildSpaceShareText(it: Extract<ContentItem, { type: "space" }>) {
    const title = titleForCard(it);
    const code = it.joinCode ? it.joinCode.trim() : "";

    if (locale === "nb") {
      return code
        ? `Bli med i "${title}".\n\nBruk koden: ${code}`
        : `Bli med i "${title}".`;
    }

    if (locale === "pt") {
      return code
        ? `Entre em "${title}".\n\nUse o código: ${code}`
        : `Entre em "${title}".`;
    }

    return code ? `Join "${title}".\n\nUse code: ${code}` : `Join "${title}".`;
  }

  async function refresh() {
    const sequence = ++refreshSequence.current;
    if (!uid || !hasOwnWork) {
      setItems([]);
      setNotes([]);
      setWarnings([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setWarnings([]);
    setErr(null);

    try {
      const args: LoadMyContentArgs = { db, mode: contentMode, uid, isAnon, locale, includeSpaceContent: !isStudent };
      const [contentResult, posterResult, tourResult] = await Promise.allSettled([
        loadMyContent(args),
        !isAnon && (isTeacher || isCreator || isParent) ? fetchPosterContentItems(uid, locale) : Promise.resolve([]),
        role === "teacher" ? listTours(uid) : Promise.resolve([]),
      ]);
      if (sequence !== refreshSequence.current) return;
      if (contentResult.status === "rejected") throw contentResult.reason;
      const res = contentResult.value;
      const posters = posterResult.status === "fulfilled" ? posterResult.value : [];
      const tours = tourResult.status === "fulfilled" ? tourResult.value.map(summary => ({
        type: "tour" as const, id: summary.id, title: summary.title || exploreCopy(locale).untitled,
        updatedAt: new Date(summary.updatedAt), meta: [summary.level, summary.language, outdoorCopy(locale).tours], summary,
      })) : [];
      setItems([...res.items, ...posters, ...tours]);
      setNotes(res.notes);
      const contentWarnings = res.warnings.filter(warning => (!posters.length && !tours.length) || !warning.startsWith("Fant ingen dokumenter i feeden"));
      setWarnings([...contentWarnings,
        ...(posterResult.status === "rejected" ? [t("posters.loadFailed")] : []),
        ...(tourResult.status === "rejected" ? [outdoorCopy(locale).listFailed] : []),
      ]);
    } catch (e: unknown) {
      if (sequence === refreshSequence.current) setErr(e instanceof Error ? e.message : t("errors.loadFailed"));
    } finally {
      if (sequence === refreshSequence.current) setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    return invalidateRefresh;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, isAnon, role, locale, hasOwnWork, invalidateRefresh]);

  useEffect(() => {
    if (!canUsePublishActions || mySpaces.length === 0 || !items.some(usesSpaceSharingStatus)) {
      setSharedSpaceNamesByItemKey({});
      return;
    }

    let cancelled = false;

    async function loadSharedSpaceNames() {
      const next: Record<string, Set<string>> = {};
      const add = (key: string, spaceName: string) => {
        if (!next[key]) next[key] = new Set<string>();
        next[key].add(spaceName);
      };

      await Promise.all(
        mySpaces.map(async (space) => {
          const spaceName = titleForCard(space);

          try {
            const lessonsSnap = await getDocs(collection(db, "spaces", space.id, "lessons"));
            lessonsSnap.forEach((lessonDoc) => {
              const data = lessonDoc.data() as Record<string, unknown>;
              if (data.archived === true || data.status === "archived") return;
              if (data.sourceType !== "myContent") return;
              const sourceId = safeString(data.sourceId);
              if (sourceId) add(`lesson:${sourceId}`, spaceName);
            });
          } catch {
            // ignore unreadable spaces here; the share button still works from the modal.
          }

          try {
            const writingSnap = await getDocs(collection(db, "spaces", space.id, "writingActivities"));
            writingSnap.forEach((activityDoc) => {
              const data = activityDoc.data() as Record<string, unknown>;
              if (data.archived === true || data.status === "archived") return;
              const sourceActivityId = safeString(data.sourceActivityId);
              if (sourceActivityId) add(`writingActivity:${sourceActivityId}`, spaceName);
            });
          } catch {
            // ignore unreadable spaces here; the share button still works from the modal.
          }
        })
      );

      if (cancelled) return;

      setSharedSpaceNamesByItemKey(
        Object.fromEntries(Object.entries(next).map(([key, names]) => [key, Array.from(names).sort()]))
      );
    }

    void loadSharedSpaceNames();

    return () => {
      cancelled = true;
    };
  }, [canUsePublishActions, items, mySpaces, titleForCard]);

  useEffect(() => {
    if (!isParent || !uid || mySpaces.length === 0) {
      setParentSpaceMeta({});
      return;
    }

    const allUnsubs: Array<() => void> = [];

    for (const s of mySpaces) {
      const spaceId = s.id;
      const lessonState: Record<string, { status: string | null; hasAi: boolean }> = {};
      const reviewState: Record<string, boolean> = {};
      const innerUnsubs: Array<() => void> = [];

      const push = (
        lessonCount: number,
        activeLessonTitle: string | null,
        activeLessonId: string | null
      ) => {
        const submittedCount = Object.values(lessonState).filter((x) => {
          const st = String(x.status ?? "").toLowerCase();
          return st === "submitted" || st === "reviewed" || st === "approved";
        }).length;

        const draftCount = Object.values(lessonState).filter((x) => {
          const st = String(x.status ?? "").toLowerCase();
          return st === "draft" || st === "needs_work";
        }).length;

        const aiFeedbackCount = Object.values(lessonState).filter((x) => x.hasAi).length;
        const reviewCount = Object.values(reviewState).filter(Boolean).length;
        const activeSubmissionStatus = activeLessonId ? lessonState[activeLessonId]?.status ?? null : null;

        setParentSpaceMeta((old) => ({
          ...old,
          [spaceId]: {
            lessonCount,
            submittedCount,
            draftCount,
            aiFeedbackCount,
            reviewCount,
            activeLessonTitle,
            activeSubmissionStatus,
          },
        }));
      };

      const lessonsQuery = query(
        collection(db, "spaces", spaceId, "lessons"),
        orderBy("updatedAt", "desc")
      );

      const unsubLessons = onSnapshot(
        lessonsQuery,
        (snap) => {
          innerUnsubs.forEach((u) => u());
          innerUnsubs.length = 0;

          Object.keys(lessonState).forEach((k) => delete lessonState[k]);
          Object.keys(reviewState).forEach((k) => delete reviewState[k]);

          const lessons: Array<{ id: string; data: AssignmentDoc }> = [];
          snap.forEach((d) => {
            lessons.push({ id: d.id, data: d.data() as AssignmentDoc });
          });

          const activeLessonId =
            ((s as unknown as { activeLessonId?: string }).activeLessonId ?? null) || null;

          const activeLessonTitle =
            ((s as unknown as { activeLessonTitle?: string }).activeLessonTitle ?? null) ||
            (activeLessonId ? lessons.find((x) => x.id === activeLessonId)?.data.title ?? null : null);

          push(lessons.length, activeLessonTitle, activeLessonId);

          for (const lesson of lessons) {
            const submissionId = buildParentSubmissionId(spaceId, lesson.id, uid);

            const unsubSubmission = onSnapshot(
              doc(db, "spaces", spaceId, "lessons", lesson.id, "submissions", submissionId),
              (submissionSnap) => {
                if (!submissionSnap.exists()) {
                  lessonState[lesson.id] = { status: null, hasAi: false };
                } else {
                  const data = submissionSnap.data() as ParentSpaceSubmissionDoc;
                  lessonState[lesson.id] = {
                    status: safeString(data.status),
                    hasAi: !!safeString(data.aiFeedback),
                  };
                }

                push(lessons.length, activeLessonTitle, activeLessonId);
              },
              () => { }
            );

            const unsubReview = onSnapshot(
              doc(db, "spaces", spaceId, "lessons", lesson.id, "parentReviews", uid),
              (reviewSnap) => {
                reviewState[lesson.id] = reviewSnap.exists();
                push(lessons.length, activeLessonTitle, activeLessonId);
              },
              () => { }
            );

            innerUnsubs.push(unsubSubmission, unsubReview);
          }
        },
        () => { }
      );

      allUnsubs.push(unsubLessons);
      allUnsubs.push(() => innerUnsubs.forEach((u) => u()));
    }

    return () => {
      allUnsubs.forEach((u) => u());
    };
  }, [isParent, uid, mySpaces, t]);

  const emptyHint = useMemo(() => {
    if (isAnon) {
      return (
        <>
          <p className="opacity-85">{t("empty.guest.line1")}</p>
          <p className="opacity-85">
            {t.rich("empty.guest.line2", {
              join: (chunks) => (
                <Link href={`/${locale}/join`} className="underline">
                  {chunks}
                </Link>
              ),
              login: (chunks) => (
                <Link href={`/${locale}/login`} className="underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </>
      );
    }
    return <p className="opacity-85">{t("empty.authed")}</p>;
  }, [isAnon, t, locale]);

  async function openShareModal(opts: {
    title: string;
    url: string;
    text?: string;
    kind?: "lesson" | "space" | "generic";
    lesson?: Extract<ContentItem, { type: "lesson" }> | null;
    tone?: ShareTone;
  }) {
    setCopied(false);
    setQrDataUrl("");
    setShareTitle(opts.title);
    setShareUrl(opts.url);
    setShareOpen(true);

    try {
      const dataUrl = await QRCode.toDataURL(opts.url, {
        margin: 1,
        scale: 7,
        errorCorrectionLevel: "M",
      });
      setQrDataUrl(dataUrl);
    } catch {
      setQrDataUrl("");
    }
  }

  function closeShare() {
    setShareOpen(false);
    setShareTitle("");
    setShareUrl("");
    setQrDataUrl("");
    setCopied(false);
  }

  async function copyShareUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  async function openShareForLesson(it: Extract<ContentItem, { type: "lesson" }>) {
    const title = titleForCard(it);
    let pid = it.activePublishedId || it.id;
    const shouldAutoPublishForShare = role === "teacher" && !isReadingTestLesson(it);

    if (!it.activePublishedId) {
      try {
        const snap = await getDoc(doc(db, "lessons", it.id));
        const dUnknown = snap.data() as unknown;
        const d = isRecord(dUnknown) ? dUnknown : {};
        if (typeof d.activePublishedId === "string" && d.activePublishedId) {
          pid = d.activePublishedId;
        } else if (shouldAutoPublishForShare) {
          const resp = await authedPost<{
            publishedId?: string;
            publishedLessonId?: string;
            id?: string;
          }>("/api/publish", {
            id: it.id,
            visibility: "unlisted",
          });

          pid = resp.publishedId || resp.publishedLessonId || resp.id || it.id;

          await updateDoc(doc(db, "lessons", it.id), {
            status: "published",
            activePublishedId: pid,
            publishVisibility: "unlisted",
            showInLibrary: false,
            "publish.visibility": "unlisted",
            updatedAt: serverTimestamp(),
          });

          await refresh();
        }
      } catch {
        setErr(t("errors.publishFailed"));
        return;
      }
    }

    await openShareModal({
      title,
      url: `${getOrigin()}/${locale}/student/lesson/${pid}`,
      text: getSharePresetText("example1"),
      kind: "lesson",
      lesson: it,
      tone: "professional",
    });
  }

  async function openShareForQuiz(it: Extract<ContentItem, { type: "lesson" }>) {
    const key = `${it.type}:${it.id}`;
    const title = titleForCard(it);
    setErr(null);
    setBusy(key, true);

    try {
      const res = await authedPost<{ publishedId?: string; publishedLessonId?: string; error?: string }>("/api/quiz/share", {
        lessonId: it.id,
      });
      const publishedId = res.publishedId || res.publishedLessonId || "";
      if (!publishedId) throw new Error(res.error || safeMsg("errors.publishFailed", "Kunne ikke oppdatere publiseringsstatus"));
      if (publishedId !== it.activePublishedId) await refresh();

      await openShareModal({
        title,
        url: `${getOrigin()}/${locale}/321quiz/${publishedId}`,
        text: safeMsg("shareQuiz.text", `Jeg deler en quiz fra 321quiz: ${title}`),
        kind: "generic",
        lesson: it,
        tone: "friendly",
      });
    } catch (event) {
      setErr(event instanceof Error ? event.message : safeMsg("errors.publishFailed", "Kunne ikke oppdatere publiseringsstatus"));
    } finally {
      setBusy(key, false);
    }
  }

  async function openShareForSpace(it: Extract<ContentItem, { type: "space" }>) {
    const code = it.joinCode ? encodeURIComponent(it.joinCode) : "";
    const url = code
      ? `${getOrigin()}/${locale}/join?code=${code}`
      : `${getOrigin()}${itemOpenHref(it)}`;

    await openShareModal({
      title: titleForCard(it),
      url,
      text: buildSpaceShareText(it),
      kind: "space",
      lesson: null,
      tone: "professional",
    });
  }

  function openPickSpace(opts: {
    lessonId: string;
    title: string;
    sourceType: "myContent" | "library";
    sourceId: string;
    mode?: "space" | "board" | "writing";
  }) {
    setErr(null);
    setPickLesson({
      ...opts,
      audioReadingEnabled: false,
      audioReadingRequired: true,
    });
    setPickSpaceQuery("");
    setPickSpaceVisibleCount(8);
    setPickSpaceOpen(true);
  }

  function closePickSpace() {
    setPickSpaceOpen(false);
    setPickLesson(null);
    setPickSpaceQuery("");
    setPickSpaceVisibleCount(8);
  }

  async function assignLessonToSpace(spaceId: string) {
    if (!pickLesson) return;
    if (!shareableSpaces.some((space) => space.id === spaceId)) return;

    if (pickLesson.mode === "board") {
      await sendQuizToBoard(spaceId);
      return;
    }

    if (pickLesson.mode === "writing") {
      const key = `writingToSpace:${spaceId}:${pickLesson.sourceId}`;
      setErr(null);
      setBusy(key, true);

      try {
        await authedPost(`/api/teacher/writing-activities/${pickLesson.sourceId}/assign-space`, { spaceId });
        closePickSpace();
        router.push(`/${locale}/teacher/spaces/${spaceId}`);
      } catch (e: unknown) {
        setErr(assignmentError(e));
      } finally {
        setBusy(key, false);
      }
      return;
    }

    const key = `shareToSpace:${spaceId}:${pickLesson.sourceType}:${pickLesson.sourceId}`;
    setErr(null);
    setBusy(key, true);

    try {
      const apiPath =
        role === "parent"
          ? `/api/parent/spaces/${spaceId}/assign`
          : `/api/teacher/spaces/${spaceId}/assign`;

      await authedPost(apiPath, {
        sourceType: pickLesson.sourceType,
        sourceId: pickLesson.sourceId,
        title: pickLesson.title || t("fallback.untitledTask"),
        audioReadingEnabled: pickLesson.audioReadingEnabled === true,
        audioReadingRequired:
          pickLesson.audioReadingEnabled === true &&
          pickLesson.audioReadingRequired !== false,
      });

      closePickSpace();

      if (role === "parent") {
        router.push(`/${locale}/parent/spaces/${spaceId}`);
      } else {
        router.push(`/${locale}/teacher/spaces/${spaceId}`);
      }
    } catch (e: unknown) {
      setErr(assignmentError(e));
    } finally {
      setBusy(key, false);
    }
  }

  function assignmentError(error: unknown) {
    if (!(error instanceof Error)) return t("errors.assignFailed");
    if (error.message === PARENT_SPACE_NOT_AVAILABLE_MESSAGE) return tFamily("errors.assignmentUnavailable");
    return error.message === SPACE_NOT_OPEN_MESSAGE ? t("shareToSpace.spaceNotActive") : error.message;
  }

  async function setPublished(lessonId: string, nextPublished: boolean) {
    const key = `lesson:${lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      const lessonRef = doc(db, "lessons", lessonId);
      const lessonSnap = await getDoc(lessonRef);
      if (!lessonSnap.exists()) throw new Error(t("errors.lessonNotFound"));

      const dataUnknown = lessonSnap.data() as unknown;
      const data = isRecord(dataUnknown) ? dataUnknown : {};

      if ((data as { deletedAt?: unknown }).deletedAt) {
        throw new Error(t("errors.cannotPublishDeleted"));
      }

      if (nextPublished) {
        const vis = "public";

        const resp = await authedPost<{
          publishedId?: string;
          publishedLessonId?: string;
          id?: string;
        }>("/api/publish", {
          id: lessonId,
          visibility: vis,
          showInLibrary: vis === "public",
        });

        const publishedId = resp.publishedId || resp.publishedLessonId || resp.id || lessonId;

        await updateDoc(lessonRef, {
          status: "published",
          activePublishedId: publishedId,
          publishVisibility: vis,
          showInLibrary: vis === "public",
          "publish.visibility": vis,
          updatedAt: serverTimestamp(),
        });
      } else {
        const publishedId =
          typeof (data as { activePublishedId?: unknown }).activePublishedId === "string" &&
            (data as { activePublishedId?: string }).activePublishedId
            ? (data as { activePublishedId?: string }).activePublishedId!
            : typeof (data as { publishedLessonId?: unknown }).publishedLessonId === "string" &&
                (data as { publishedLessonId?: string }).publishedLessonId
              ? (data as { publishedLessonId?: string }).publishedLessonId!
              : lessonId;

        await authedPost("/api/unpublish", { id: publishedId, draftId: lessonId });

        await updateDoc(lessonRef, {
          status: "draft",
          activePublishedId: null,
          updatedAt: serverTimestamp(),
        });
      }

      await refresh();
    } catch (e: unknown) {
      setErr(publishErrorMessage(e));
      await refresh();
    } finally {
      setBusy(key, false);
    }
  }

  async function deleteLessonSoft(lessonId: string, title: string) {
    const msg = t("confirm.deleteLesson", { title: title ? `: "${title}"` : "" });
    const ok = confirm(msg);
    if (!ok) return;

    const key = `lesson:${lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      try {
        const snap = await getDoc(doc(db, "lessons", lessonId));
        const dUnknown = snap.data() as unknown;
        const d = isRecord(dUnknown) ? dUnknown : {};
        const publishedId =
          typeof (d as { activePublishedId?: unknown }).activePublishedId === "string" &&
            (d as { activePublishedId?: string }).activePublishedId
            ? (d as { activePublishedId?: string }).activePublishedId!
            : typeof (d as { publishedLessonId?: unknown }).publishedLessonId === "string" &&
                (d as { publishedLessonId?: string }).publishedLessonId
              ? (d as { publishedLessonId?: string }).publishedLessonId!
              : lessonId;

        await authedPost("/api/unpublish", { id: publishedId, draftId: lessonId });
      } catch {
        // ignore
      }

      await updateDoc(doc(db, "lessons", lessonId), {
        status: "draft",
        activePublishedId: null,
        deletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await refresh();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : t("errors.deleteFailed"));
    } finally {
      setBusy(key, false);
    }
  }


  async function deleteSubmissionFromArchive(submissionId: string, title: string) {
    const msg = t("confirm.deleteSubmission", {
      title: title ? `: "${title}"` : "",
    });

    const ok = confirm(msg);
    if (!ok) return;

    const key = `submission:${submissionId}`;

    setErr(null);
    setBusy(key, true);

    try {
      await authedPost("/api/content/archive-submission", {
        submissionId,
      });

      await refresh();
    } catch (e: unknown) {
      setErr(
        e instanceof Error
          ? e.message
          : t("errors.deleteSubmissionFailed")
      );
    } finally {
      setBusy(key, false);
    }
  }

  async function restoreLesson(lessonId: string, title: string) {
    const msg = t("confirm.restoreLesson", { title: title ? `: "${title}"` : "" });
    const ok = confirm(msg);
    if (!ok) return;

    const key = `lesson:${lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      await updateDoc(doc(db, "lessons", lessonId), {
        deletedAt: null,
        updatedAt: serverTimestamp(),
      });
      await refresh();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : t("errors.restoreFailed"));
    } finally {
      setBusy(key, false);
    }
  }

  async function deleteWritingActivitySoft(activityId: string, title: string) {
    const msg = t("confirm.deleteLesson", { title: title ? `: "${title}"` : "" });
    const ok = confirm(msg);
    if (!ok) return;

    const key = `writing:${activityId}`;
    setErr(null);
    setBusy(key, true);

    try {
      await updateDoc(doc(db, "writingActivities", activityId), {
        status: "draft",
        deletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await refresh();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : t("errors.deleteFailed"));
    } finally {
      setBusy(key, false);
    }
  }

  function requestPublishChange(lessonId: string, title: string, nextPublished: boolean, quiz = false) {
    if (!nextPublished) {
      void setPublished(lessonId, false);
      return;
    }

    setPublishSigned(false);
    setPublishConfirm({ lessonId, title, quiz });
  }

  function closePublishConfirm() {
    setPublishConfirm(null);
    setPublishSigned(false);
  }

  async function confirmPublish() {
    if (!publishConfirm || !publishSigned) return;
    const lessonId = publishConfirm.lessonId;
    closePublishConfirm();
    await setPublished(lessonId, true);
  }

  async function openMathAttemptFromLesson(lessonId: string) {
    const key = `openMath:${lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      const snap = await getDoc(doc(db, "lessons", lessonId));
      if (!snap.exists()) throw new Error("Math worksheet not found");

      const rawUnknown = snap.data() as unknown;
      const raw = isRecord(rawUnknown) ? rawUnknown : {};

      const mathType =
        safeString(raw.mathType) ||
        safeString(raw.contentType) ||
        "";

      const isFractionWorksheet =
        mathType === "fractions" ||
        mathType === "fraction_worksheet" ||
        isRecord(raw.fractionWorksheet);

      const worksheet = isFractionWorksheet
        ? raw.fractionWorksheet ?? raw.mathWorksheet
        : raw.mathWorksheet;

      if (!worksheet || typeof worksheet !== "object") {
        throw new Error("Missing math worksheet");
      }

      if (isFractionWorksheet) {
        const res = await authedPost<{ ok?: boolean; id?: string }>(
          "/api/math/fractions/save-attempt",
          {
            worksheet,
            answersByTaskId: {},
            auto: null,
          }
        );

        if (!res?.id) {
          throw new Error("Attempt was created without id");
        }

        router.push(`/${locale}/math/fractions/attempts/${res.id}`);
        return;
      }

      const res = await authedPost<{ ok?: boolean; id?: string }>(
        "/api/math/geometry/save-attempt",
        {
          worksheet,
          answersByTaskId: {},
          auto: null,
          aiFeedback: null,
        }
      );

      if (!res?.id) {
        throw new Error("Attempt was created without id");
      }

      router.push(`/${locale}/math/geometry/attempts/${res.id}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to open math attempt");
    } finally {
      setBusy(key, false);
    }
  }

  async function copyText(txt: string) {
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      // ignore
    }
  }

  function cleanMetaForCard(it: ContentItem): string {
    if (isListeningTestLesson(it)) return `${getListeningCopy(locale).studentTitle} · Beta · ${it.type === "lesson" ? it.level ?? "" : ""}`;
    if (isGrammarTestLesson(it)) return `Grammatikk og rettskriving · Beta · ${it.type === "lesson" ? it.level ?? "" : ""}`;
    const meta = it.meta?.filter(Boolean) ?? [];
    const hasLessonTitle = meta.some((m) => typeof m === "string" && m.startsWith("Lesson: "));
    const mathUiTags = new Set([
      "math",
      "math_worksheet",
      "math-generator",
      "math_generator",
      "geometry",
      "geometry_worksheet",
      "algebra",
      "fractions",
      "fraction_worksheet",
      "percent",
      "equations",
      "measurement",
      "comparison",
      "comparison_worksheet",
      "algebra",
      "algebra_worksheet",
      "powers",
      "powers_worksheet",
      "factorization",
      "factorization_worksheet",
      "place_value",
      "place_value_worksheet",
      "word_problems",
      "word_problems_worksheet",
      "volume",
      "volume_worksheet",
      "pythagoras",
      "pythagoras_worksheet",
      "sequences",
      "sequences_worksheet",
      "scale",
      "order_operations",
      "functions",
      "angles",
      "probability",
      "order_operations_worksheet",
      "functions_worksheet",
      "angles_worksheet",
      "probability_worksheet",
      "scale_worksheet",
      "coordinates",
      "coordinates_worksheet",
      "statistics",
      "statistics_worksheet",
      "clock",
      "clock_worksheet",
      "number_line",
      "number_line_worksheet",
      "percentage",
      "percentage_worksheet",
      "reading_test",
      "audio_reading",
      "lydlesing",
      "read_aloud",
      "practice",
    ]);

    const seenTextTypes = new Set<string>();
    const filteredMeta: string[] = [];

    for (const m of meta) {
      if (typeof m !== "string") continue;
      if (hasLessonTitle && m.startsWith("lesson:")) continue;
      if (m.startsWith("space:")) continue;
      const normalized = m.trim();
      const lower = normalized.toLowerCase();
      if (mathUiTags.has(lower)) continue;

      const textTypeKey = normalizeTextTypeKey(normalized);
      if (textTypeKey && textTypeKey !== "other") {
        if (!seenTextTypes.has(textTypeKey)) {
          seenTextTypes.add(textTypeKey);
          filteredMeta.push(getTextTypeLabel(textTypeKey, locale));
        }
        continue;
      }

      if (!filteredMeta.includes(normalized)) {
        filteredMeta.push(normalized);
      }
    }

    return filteredMeta.join(" · ");
  }

  function submissionPdfHref(ss: Extract<ContentItem, { type: "submission" }>) {
    const lessonId =
      typeof (ss as { lessonId?: unknown }).lessonId === "string"
        ? (ss as { lessonId?: string }).lessonId
        : "";

    const sourceId =
      typeof (ss as { sourceId?: unknown }).sourceId === "string"
        ? (ss as { sourceId?: string }).sourceId
        : "";

    const publishedLessonId =
      typeof (ss as { publishedLessonId?: unknown }).publishedLessonId === "string"
        ? (ss as { publishedLessonId?: string }).publishedLessonId
        : "";

    const id = lessonId || sourceId || publishedLessonId;

    if (!id) return itemOpenHref(ss);

    const isMath = isMathContent(ss);

    return isMath
      ? `/${locale}/producer/math/${id}/print`
      : `/${locale}/producer/${id}/print`;
  }

  function buildActions(it: ContentItem): ActionItem[] {
    if (it.type === "learningPoster" || it.type === "tour") return [];
    const key = `${it.type}:${it.id}`;
    const busy = !!busyByKey[key];

    if (isAnon) {
      return [
        {
          key: "open",
          label: t("actions.open"),
          disabled: busy,
          onClick: () => router.push(itemOpenHref(it)),
        },
      ];
    }

    if (it.type === "submission") {
      const ss = it as Extract<ContentItem, { type: "submission" }>;

      const status = (ss.status ?? "").toLowerCase();
      const isReviewed =
        status === "reviewed" || status === "approved";

      const canEditSubmission =
        role === "student" &&
        !isReviewed &&
        !isTeacherSpaceSubmission(ss);
      const hasStartedSubmission =
        (ss as Extract<ContentItem, { type: "submission" }> & { hasAnswers?: boolean }).hasAnswers === true;

      const canShareSubmissionToSpace =
        (isTeacher || isParent) &&
        mySpaces.length > 0 &&
        !!ss.lessonId &&
        !isTeacherSpaceSubmission(ss);

      const publishedShareId =
        typeof (ss as { publishedLessonId?: unknown }).publishedLessonId === "string" &&
          (ss as { publishedLessonId?: string }).publishedLessonId
          ? (ss as { publishedLessonId?: string }).publishedLessonId!
          : typeof (ss as { sourceId?: unknown }).sourceId === "string" &&
            (ss as { sourceId?: string }).sourceId
            ? (ss as { sourceId?: string }).sourceId!
            : ss.lessonId || "";

      const canShareSubmissionPublic =
        isTeacher &&
        isLibraryPractice(ss) &&
        !!publishedShareId;

      const canShowEditDisabled =
        isTeacher && isLibraryPractice(ss);
      const canPdfSubmission = true;
      const pdfHref = submissionPdfHref(ss);

      return [
        {
          key: "open",
          label: canEditSubmission && hasStartedSubmission
            ? t("actions.editAnswers")
            : t("actions.open"),
          disabled: busy,
          onClick: () => router.push(itemOpenHref(ss)),
        },
        ...(canPdfSubmission
          ? [
            {
              key: "pdf",
              label: t("actions.pdf"),
              disabled: busy,
              onClick: () => router.push(pdfHref),
            },
          ]
          : []),

        ...(canShowEditDisabled
            ? [
              {
                key: "edit",
                label: t("actions.edit"),
                disabled: true,
                onClick: () => { },
              },
            ]
            : []),

        ...(canShareSubmissionPublic
          ? [
            {
              key: "share",
              label: t("actions.share"),
              disabled: busy,
              onClick: () =>
                openShareModal({
                  title: titleForCard(ss),
                  url: `${getOrigin()}/${locale}/student/lesson/${publishedShareId}`,
                  text: getSharePresetText("example1"),
                  kind: "lesson",
                  tone: "professional",
                }),
            },
          ]
          : []),

        ...(canShareSubmissionToSpace
          ? [
            {
              key: "shareToSpace",
              label: t("actions.shareToSpace"),
              disabled: busy,
              onClick: () =>
                openPickSpace({
                  lessonId: ss.lessonId || "",
                  title: titleForCard(ss),
                  sourceType: isLibraryPractice(ss)
                    ? "library"
                    : "myContent",
                  sourceId: ss.lessonId || "",
                }),
            },
          ]
          : []),

        ...(isTeacher
          ? [
            {
              key: "addToCourse",
              label: "Add to course",
              disabled: true,
              onClick: () => { },
            },
          ]
          : []),

        {
          key: "deleteFromArchive",
          label: t("actions.deleteFromArchive"),
          danger: true,
          disabled: busy,
          onClick: () =>
            deleteSubmissionFromArchive(
              ss.id,
              titleForCard(ss)
            ),
        },
      ];
    }

    if (it.type === "space") {
      const sp = it as Extract<ContentItem, { type: "space" }>;
      const code = sp.joinCode || "";
      const joinUrl = code ? `${getOrigin()}/${locale}/join?code=${encodeURIComponent(code)}` : "";

      const canShareSpace = role === "teacher";

      return [
        {
          key: "open",
          label: t("actions.open"),
          disabled: busy,
          onClick: () => router.push(itemOpenHref(sp)),
        },
        ...(!isParent
          ? [
            {
              key: "board",
              label: t("actions.board"),
              disabled: busy,
              onClick: () => router.push(spaceBoardHref(sp.id)),
            },
          ]
          : []),
        ...(canShareSpace && code
          ? [
            {
              key: "copyCode",
              label: t("actions.copyJoinCode"),
              disabled: busy,
              onClick: () => copyText(code),
            },
          ]
          : []),
        ...(canShareSpace
          ? [
            {
              key: "share",
              label: t("actions.shareLinkQr"),
              disabled: busy,
              onClick: () => openShareForSpace(sp),
            },
          ]
          : []),
        ...(canShareSpace && joinUrl
          ? [
            {
              key: "copyJoinLink",
              label: t("actions.copyJoinLink"),
              disabled: busy,
              onClick: () => copyText(joinUrl),
            },
          ]
          : []),
      ];
    }

    if (it.type === "writingActivity") {
      const wa = it as Extract<ContentItem, { type: "writingActivity" }>;
      const canAssignWriting = isTeacher && mySpaces.length > 0;
      const isDeleted = isDeletedItem(wa);

      return [
        {
          key: "open",
          label: t("actions.open"),
          disabled: busy,
          onClick: () => router.push(itemOpenHref(wa)),
        },
        {
          key: "edit",
          label: t("actions.edit"),
          disabled: busy,
          onClick: () => router.push(itemOpenHref(wa)),
        },
        ...(canAssignWriting
          ? [
            {
              key: "shareToSpace",
              label: t("actions.shareToSpace"),
              disabled: busy,
              onClick: () =>
                openPickSpace({
                  lessonId: wa.id,
                  title: titleForCard(wa),
                  sourceType: "myContent",
                  sourceId: wa.id,
                  mode: "writing",
                }),
            },
          ]
          : []),
        ...(!isDeleted
          ? [
            {
              key: "delete",
              label: t("actions.delete"),
              danger: true,
              disabled: busy,
              onClick: () => deleteWritingActivitySoft(wa.id, titleForCard(wa)),
            },
          ]
          : []),
      ];
    }

    const ls = it as Extract<ContentItem, { type: "lesson" }>;
    const status = (ls.status ?? "draft") as LessonStatus;
    const isPublished = status === "published";
    const isDeleted = isDeletedItem(ls);
    const isReadingTest = isReadingTestLesson(ls);
    const isPodcastWorkshop = isPodcastWorkshopLesson(ls);
    const isImageWriting = isImageWritingLesson(ls);
    const isQuiz = isQuizLesson(ls);
    const isImportedQuiz = isImportedQuizLesson(ls);
    const isMath = isMathContent(ls);
    const mathSubtype = getMathSubtype(ls);
    const mathSubtypeText = mathSubtypeLabel(mathSubtype);

    const canPublish = isTeacherApproved && !isDeleted;
    const canDelete = (isTeacher || isParent || isStudent) && !busy;
    const canShareToSpace = mySpaces.length > 0 && (isTeacher || isParent) && !isDeleted;
    const canEdit = (isTeacher || isParent || isStudent) && !isDeleted;
    const canShareReadingTest = !isDeleted && isReadingTest && (isTeacher || isParent || isStudent);
    const canSharePublic = isTeacher && !isDeleted && !isReadingTest;
    const canPdf = isTeacher && !isDeleted && !isReadingTest;
    const canStartImageLive = isTeacher && isImageWriting && !isDeleted;

    const editHref = lessonEditHref(ls);
    const pdfHref = isMath
      ? `/${locale}/producer/math/${ls.id}/print`
      : isImageWriting
        ? `/${locale}/producer/image-writing/${ls.id}/print`
      : `/${locale}/producer/${ls.id}/print`;
    const isMathArchive = isMathArchiveItem(ls);

    const restoreAction: ActionItem[] =
      showDeleted && isDeleted && (isTeacher || isParent)
        ? [
          {
            key: "restore",
            label: t("actions.restore"),
            disabled: busy,
            onClick: () => restoreLesson(ls.id, titleForCard(ls)),
          },
        ]
        : [];

    if (isGrammarTestLesson(ls)) {
      return [
        ...restoreAction,
        {key:"open",label:t("actions.open"),disabled:busy||isDeleted,onClick:()=>router.push(grammarEditHref(locale,ls.id))},
        ...(canEdit?[{key:"edit",label:t("actions.edit"),disabled:busy,onClick:()=>router.push(grammarEditHref(locale,ls.id))}]:[]),
        ...(canShareToSpace&&!isDeleted?[{key:"shareToSpace",label:shareActionLabel,disabled:busy,onClick:()=>openPickSpace({lessonId:ls.id,title:titleForCard(ls),sourceType:"myContent",sourceId:ls.id})}]:[]),
        ...(!isDeleted?[{key:"delete",label:t("actions.delete"),danger:true,disabled:busy||!canDelete,onClick:()=>deleteLessonSoft(ls.id,titleForCard(ls))}]:[]),
      ];
    }
    if (isListeningTestLesson(ls)) {
      return [
        ...restoreAction,
        {key:"open",label:t("actions.open"),disabled:busy||isDeleted,onClick:()=>router.push(editHref)},
        ...(canEdit?[{key:"edit",label:t("actions.edit"),disabled:busy,onClick:()=>router.push(editHref)}]:[]),
        ...(!isDeleted?[{key:"delete",label:t("actions.delete"),danger:true,disabled:busy||!canDelete,onClick:()=>deleteLessonSoft(ls.id,titleForCard(ls))}]:[]),
      ];
    }

    if (isPodcastWorkshop) {
      return [
        ...restoreAction,
        ...(canEdit
          ? [
            {
              key: "edit",
              label: t("actions.edit"),
              disabled: busy,
              onClick: () => router.push(editHref),
            },
          ]
          : []),
        ...(canShareToSpace
          ? [
            {
              key: "shareToSpace",
              label: t("actions.shareToSpace"),
              disabled: busy,
              onClick: () =>
                openPickSpace({
                  lessonId: ls.id,
                  title: titleForCard(ls),
                  sourceType: "myContent",
                  sourceId: ls.id,
                }),
            },
          ]
          : []),
        {
          key: "delete",
          label: t("actions.delete"),
          danger: true,
          disabled: busy || !canDelete,
          onClick: () => deleteLessonSoft(ls.id, titleForCard(ls)),
        },
      ];
    }

    if (isMathArchive) {
      return [
        ...restoreAction,
        ...(isStudent && !isDeleted && mathSubtype !== "algebra" && mathSubtype !== "powers" && mathSubtype !== "factorization" && mathSubtype !== "place_value" && mathSubtype !== "word_problems" && mathSubtype !== "volume" && mathSubtype !== "pythagoras" && mathSubtype !== "sequences" && mathSubtype !== "order_operations" && mathSubtype !== "functions" && mathSubtype !== "angles" && mathSubtype !== "probability" && mathSubtype !== "scale" && mathSubtype !== "coordinates" && mathSubtype !== "statistics" && mathSubtype !== "clock" && mathSubtype !== "number_line" && mathSubtype !== "comparison" && mathSubtype !== "percentage" && mathSubtype !== "equations"
          ? [
            {
              key: "openMath",
              label: t("math.openDigital"),
              disabled: busy,
              onClick: () => openMathAttemptFromLesson(ls.id),
            },
          ]
          : []),
        {
          key: "previewMath",
          label: t("math.openPreview"),
          disabled: busy,
          onClick: () => router.push(itemOpenHref(ls)),
        },
        ...(canEdit && !!mathSubtype && mathSubtype !== "math"
          ? [
            {
              key: "edit",
              label: t("actions.edit"),
              disabled: busy,
              onClick: () => router.push(editHref),
            },
          ]
          : []),
        ...(canShareToSpace
          ? [
            {
              key: "shareToSpace",
              label: t("actions.shareToSpace"),
              disabled: busy,
              onClick: () =>
                openPickSpace({
                  lessonId: ls.id,
                  title: titleForCard(ls),
                  sourceType: "myContent",
                  sourceId: ls.id,
                }),
            },
          ]
          : []),
        ...(canPdf
          ? [
            {
              key: "pdf",
              label: t("actions.pdf"),
              disabled: busy,
              onClick: () => router.push(pdfHref),
            },
          ]
          : []),
        {
          key: "delete",
          label: t("actions.delete"),
          danger: true,
          disabled: busy || !canDelete,
          onClick: () => deleteLessonSoft(ls.id, titleForCard(ls)),
        },
      ];
    }

    if (isQuiz) {
      const canShareQuizOpenly = !isDeleted && !isImportedQuiz && quizSourceAllowsOpenSharing(ls.quizSource);
      const hasPublishedQuiz = !isDeleted && isPublished && !!ls.activePublishedId;
      const inQuizLibrary = hasPublishedQuiz && (ls.publishVisibility ?? ls.visibility) === "public";
      return [
        ...restoreAction,
        ...(canEdit
          ? [
            {
              key: "edit",
              label: t("actions.edit"),
              disabled: busy,
              onClick: () => router.push(editHref),
            },
          ]
          : []),
        {
          key: "startQuiz",
          label: safeMsg("actions.startQuiz", "Start quiz"),
          disabled: busy,
          onClick: () => startQuizSession(ls.id),
        },
        ...(canShareToSpace
          ? [
            {
              key: "shareToBoard",
              label: safeMsg("actions.shareToBoard", "Del til tavle"),
              disabled: busy,
              onClick: () =>
                openPickSpace({
                  lessonId: ls.id,
                  title: titleForCard(ls),
                  sourceType: "myContent",
                  sourceId: ls.id,
                  mode: "board",
                }),
            },
          ]
          : []),
        ...(canShareQuizOpenly && canPublishOwnQuiz && !inQuizLibrary
          ? [{
            key: "publish",
            label: safeMsg("publishConfirm.title", "Publish to library"),
            disabled: busy,
            onClick: () => requestPublishChange(ls.id, titleForCard(ls), true, true),
          }]
          : []),
        ...(hasPublishedQuiz
          ? [{
            key: "unpublish",
            label: t("actions.unpublish"),
            disabled: busy,
            onClick: () => requestPublishChange(ls.id, titleForCard(ls), false),
          }]
          : []),
        ...(canShareQuizOpenly
          ? [{
            key: "shareQuizPublic",
            label: busy ? t("actions.working") : safeMsg("actions.shareQuizPublic", "Share an open link"),
            disabled: busy,
            onClick: () => openShareForQuiz(ls),
          }]
          : []),
        {
          key: "delete",
          label: t("actions.delete"),
          danger: true,
          disabled: busy || !canDelete,
          onClick: () => deleteLessonSoft(ls.id, titleForCard(ls)),
        },
      ];
    }

    return [
      ...restoreAction,
      {
        key: "open",
        label: t("actions.open"),
        disabled: busy,
        onClick: () => router.push(itemOpenHref(ls)),
      },

      ...(canEdit
        ? [
          {
            key: "edit",
            label: t("actions.edit"),
            disabled: busy,
            onClick: () => router.push(editHref),
          },
        ]
        : []),

      ...(canUsePublishActions
        ? [
          {
            key: isPublished ? "unpublish" : "publish",
            label: busy
              ? t("actions.working")
              : isPublished
                ? t("actions.unpublish")
                : isReadingTest
                  ? safeMsg("actions.publishToLibrary", "Publiser til Bibliotek")
                  : t("actions.publish"),
            disabled: busy || !canPublish,
            onClick: () => requestPublishChange(ls.id, titleForCard(ls), !isPublished),
          },
        ]
        : []),

      ...(isTeacher
        ? [
          {
            key: "pdf",
            label: isMath
              ? mathSubtypeText && mathSubtype !== "math"
                ? `${mathSubtypeText}-PDF`
                : t("math.pdf")
              : t("actions.pdf"),
            disabled: busy || !canPdf,
            onClick: () => router.push(pdfHref),
          },
        ]
        : []),

      ...((canSharePublic || canShareReadingTest)
        ? [
          {
            key: "share",
            label: t("actions.share"),
            disabled: busy,
            onClick: () => openShareForLesson(ls),
          },
        ]
        : []),

      ...(canShareToSpace
        ? [
          {
            key: "shareToSpace",
            label: shareActionLabel,
            disabled: busy,
            onClick: () =>
              openPickSpace({
                lessonId: ls.id,
                title: titleForCard(ls),
                sourceType: "myContent",
                sourceId: ls.id,
              }),
          },
        ]
        : []),

      ...(canStartImageLive
        ? [
          {
            key: "startImageLive",
            label: safeMsg("actions.startImageLive", "Start live"),
            disabled: busy,
            onClick: () => startImageLiveSession(ls.id),
          },
        ]
        : []),

      ...(isTeacher
        ? [
          {
            key: "addToCourse",
            label: "Add to course",
            disabled: true,
            onClick: () => { },
          },
        ]
        : []),

      {
        key: "delete",
        label: t("actions.delete"),
        danger: true,
        disabled: busy || !canDelete,
        onClick: () => deleteLessonSoft(ls.id, titleForCard(ls)),
      },
    ];
  }

  function visibleDesktopActionKeys(it: ContentItem): string[] {
    if (it.type === "submission") {
      return [
        "open",
        "edit",
        "pdf",
        "share",
        "shareToSpace",
        "addToCourse",
        "deleteFromArchive",
      ];
    }
    if (it.type === "space") return ["open", "board", "copyCode", "share", "copyJoinLink"];
    if (it.type === "writingActivity") return ["open", "shareToSpace", "edit", "delete"];
    if (isMathArchiveItem(it)) return ["openMath", "previewMath", "edit", "shareToSpace", "pdf", "delete", "restore"];
    if (isQuizLesson(it)) return ["edit", "startQuiz", "shareToBoard", "publish", "unpublish", "shareQuizPublic", "delete", "restore"];
    if (isImageWritingLesson(it)) return ["open", "edit", "startImageLive", "shareToSpace", "pdf", "delete", "restore"];
    return ["open", "edit", "publish", "unpublish", "pdf", "share", "shareToSpace", "addToCourse", "delete", "restore"];
  }

  async function sendQuizToBoard(spaceId: string) {
    if (!pickLesson) return;

    const key = `quizToBoard:${spaceId}:${pickLesson.lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      const spaceSnap = await getDoc(doc(db, "spaces", spaceId));
      if (!isSpaceOpenForSharing(spaceSnap.data())) {
        throw new Error(t("shareToSpace.spaceNotActive"));
      }
      const lessonSnap = await getDoc(doc(db, "lessons", pickLesson.lessonId));
      if (!lessonSnap.exists()) throw new Error(t("errors.lessonNotFound"));
      const data = lessonSnap.data() as Record<string, unknown>;
      const quiz = isRecord(data.quiz) ? data.quiz : {};
      const questions = Array.isArray(quiz.questions) ? quiz.questions : Array.isArray(data.tasks) ? data.tasks : [];

      await setDoc(
        doc(db, "spaces", spaceId, "board", "state"),
        {
          active: true,
          sessionId: newBoardSessionId(),
          mode: "quiz",
          endsAt: null,
          timerStartedAt: null,
          timerTotalSec: null,
          timerVisible: false,
          clearedAt: null,
          data: {
            quizTitle: safeString(quiz.title) || safeString(data.title) || pickLesson.title,
            quizDescription: safeString(quiz.description) || safeString(data.description),
            quizQuestions: questions,
            quizCurrentIndex: 0,
            quizStarted: false,
            quizShowAnswer: false,
            quizFinished: false,
            quizQuestionStartedAtByIndex: { 0: Date.now() },
            quizAutomationRunning: false,
            quizAutomationPaused: false,
            quizAutomationPhase: null,
            quizAutomationPhaseEndsAt: null,
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      closePickSpace();
      router.push(`/${locale}/teacher/spaces/${spaceId}/board`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : t("errors.assignFailed"));
    } finally {
      setBusy(key, false);
    }
  }

  async function startQuizSession(lessonId: string) {
    const key = `startQuiz:${lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      const res = await authedPost<{ sessionId?: string; error?: string }>("/api/quiz-sessions/start", { lessonId });
      if (!res.sessionId) throw new Error(res.error || "Kunne ikke starte quiz.");
      router.push(`/${locale}/quiz/host/${res.sessionId}/display`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Kunne ikke starte quiz.");
    } finally {
      setBusy(key, false);
    }
  }

  function pickImageLiveSource(data: Record<string, unknown>) {
    const imageTasks = Array.isArray(data.imageTasks) ? data.imageTasks : [];
    const firstImageTask = isRecord(imageTasks[0]) ? imageTasks[0] : {};
    const tasks = Array.isArray(data.tasks) ? data.tasks : [];
    const firstTask = isRecord(tasks[0]) ? tasks[0] : {};

    const imageUrl =
      safeString(firstImageTask.imageUrl) ||
      safeString(firstTask.imageUrl) ||
      safeString(data.coverImageUrl) ||
      safeString(data.imageUrl) ||
      "";

    const prompt =
      safeString(firstImageTask.instruction) ||
      safeString(firstTask.prompt) ||
      safeString(data.title) ||
      safeString(firstImageTask.imageDescription) ||
      "";

    return { imageUrl, prompt };
  }

  async function startImageLiveSession(lessonId: string) {
    const key = `lesson:${lessonId}`;
    setErr(null);
    setBusy(key, true);

    try {
      const lessonSnap = await getDoc(doc(db, "lessons", lessonId));
      if (!lessonSnap.exists()) throw new Error(t("errors.lessonNotFound"));

      const dataUnknown = lessonSnap.data() as unknown;
      const data = isRecord(dataUnknown) ? dataUnknown : {};
      const { imageUrl, prompt } = pickImageLiveSource(data);
      if (!imageUrl || !prompt) {
        throw new Error(safeMsg("errors.imageLiveMissing", "Fant ikke bilde og instruksjon for denne bildeoppgaven."));
      }

      const res = await authedPost<{ sessionId?: string; error?: string }>("/api/image-sessions/start", {
        prompt,
        imageUrl,
        timerSeconds: null,
      });
      if (!res.sessionId) throw new Error(res.error || safeMsg("errors.imageLiveStartFailed", "Kunne ikke starte bildeaktivitet."));
      router.push(`/${locale}/image-live/host/${res.sessionId}/display`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : safeMsg("errors.imageLiveStartFailed", "Kunne ikke starte bildeaktivitet."));
    } finally {
      setBusy(key, false);
    }
  }

  function desktopActions(it: ContentItem, actions: ActionItem[]) {
    const visible = visibleDesktopActionKeys(it);
    return visible
      .map((key) => actions.find((a) => a.key === key))
      .filter((a): a is ActionItem => Boolean(a))
      .slice(0, 6);
  }

  function desktopOverflowActions(it: ContentItem, actions: ActionItem[]) {
    const visible = new Set(desktopActions(it, actions).map((a) => a.key));
    return actions.filter((a) => !visible.has(a.key));
  }

  const counts = useMemo(() => {
    const c = { lesson: 0, writing: 0, poster: 0, tour: 0, submission: 0, space: 0, library: 0, math: 0 };

    for (const it of items) {
      if (it.type === "tour") c.tour += 1;
      else if (it.type === "learningPoster") c.poster += 1;
      else if (isWritingContentItem(it)) c.writing += 1;
      else if (it.type === "lesson") c.lesson += 1;
      else if (it.type === "submission") {
        c.submission += 1;
        if (isLibraryPractice(it)) c.library += 1;
      } else if (it.type === "space") {
        c.space += 1;
      }

      if (isMathContent(it)) c.math += 1;
    }

    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();

    return items
      .filter((it) => {
        if (showDeleted) return true;

        if (it.type === "submission") {
          const archived =
            (it as { archived?: boolean }).archived === true;

          if (archived) return false;
        }

        return !isDeletedItem(it);
      })
      .filter((it) => {
        if (filter === "all") return true;
        if (filter === "library") return isLibraryPractice(it);
        if (filter === "math") return isMathContent(it);
        if (filter === "lesson") return it.type === "lesson" && !isImageWritingLesson(it);
        if (filter === "writing") return isWritingContentItem(it);
        if (filter === "tour") return it.type === "tour";
        if (filter === "poster") return it.type === "learningPoster";
        if (filter === "submission") return it.type === "submission";
        if (filter === "space") return it.type === "space";
        return true;
      })
      .filter((it) => {
        if (!qq) return true;
        const tt = titleForCard(it).toLowerCase();
        const meta = (it.meta || []).join(" ").toLowerCase();
        const st = (it.status || "").toLowerCase();
        const author = authorNameFromItem(it)?.toLowerCase() || "";
        const cardType = cardTypeLabel(it).toLowerCase();

        return (
          tt.includes(qq) ||
          meta.includes(qq) ||
          st.includes(qq) ||
          author.includes(qq) ||
          cardType.includes(qq)
        );
      })
      .slice()
      .sort((a, b) => {
        const aa = (a.updatedAt?.getTime?.() ?? 0) || 0;
        const bb = (b.updatedAt?.getTime?.() ?? 0) || 0;
        return bb - aa;
      });
  }, [items, q, filter, showDeleted, titleForCard, cardTypeLabel]);

  const deletedLabel = t("labels.deleted");
  const showDeletedLabel = t("toggles.showDeleted");
  const deletedAtLabel = t("labels.deletedAt");

  function labelWithCount(ft: FilterType) {
    if (ft === "tour") return `${outdoorCopy(locale).tours} (${counts.tour})`;
    if (ft === "poster") return `${t("filters.posters")} (${counts.poster})`;
    const label =
      ft === "all"
        ? (t("filters.all") as string)
        : ft === "library"
          ? (t("filters.library") as string)
          : ft === "math"
            ? (t("filters.math") as string)
            : ft === "lesson"
              ? (t("filters.lessons") as string)
              : ft === "submission"
                ? (t("filters.submissions") as string)
                : ft === "writing"
                  ? safeMsg("filters.writing", "SKRIVING")
                  : isParent ? tFamily("actions.backMySpacesShort") : t("filters.spaces");

    if (ft === "lesson") return `${label} (${counts.lesson})`;
    if (ft === "writing") return `${label} (${counts.writing})`;
    if (ft === "submission") return `${label} (${counts.submission})`;
    if (ft === "space") return `${label} (${counts.space})`;
    if (ft === "library") return `${label} (${counts.library})`;
    if (ft === "math") return `${label} (${counts.math})`;

    return `${label} (${counts.lesson + counts.writing + counts.poster + counts.tour + counts.submission + counts.space})`;
  }

  const contentFilters = (["library", "math", "lesson", "writing", "poster", "tour", "submission", "space"] as const)
    .filter(ft => (ft !== "tour" || role === "teacher") && (ft !== "poster" || isTeacher || isCreator || isParent) && (ft !== "space" || !isStudent));
  const mobileFilterActions: ActionItem[] = [
    ...contentFilters.map((ft) => ({
      key: `mobile-filter-${ft}`,
      label: labelWithCount(ft),
      onClick: () => setFilter(ft),
    })),
    {
      key: "toggle-deleted",
      label: showDeleted ? t("toggles.hideDeleted") : showDeletedLabel,
      onClick: () => setShowDeleted((v) => !v),
    },
  ];

  const ownContent = hasOwnWork ? (
    <>
      {isStudent ? <h2 className="m-0 text-xl font-semibold text-slate-950">{t("student.ownWork")}</h2> : null}
      <section className="box-border w-full min-w-0 max-w-full rounded-2xl border border-slate-300 bg-slate-100 p-3 shadow-md sm:p-5">
        <div className="min-w-0">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isParent ? t("search.parentPlaceholder") : t("search.placeholder")}
            className="block w-full max-w-full box-border rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none"
          />

          <div className="mt-3 hidden flex-wrap items-center justify-between gap-2 sm:flex">
            <div className="flex flex-wrap gap-2">
              {(["all", ...contentFilters] as const).map((ft) => (
                <button
                  key={ft}
                  onClick={() => setFilter(ft)}
                  className={[
                    "rounded-full border px-3 py-2 text-sm font-extrabold",
                    filter === ft
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
                  ].join(" ")}
                  title={
                    ft === "library"
                      ? t("filterHints.library")
                      : ft === "math"
                        ? t("filterHints.math")
                        : undefined
                  }
                >
                  {labelWithCount(ft)}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-extrabold text-slate-800">
              <input
                type="checkbox"
                checked={showDeleted}
                onChange={(e) => setShowDeleted(e.target.checked)}
                className="h-4 w-4"
              />
              {showDeletedLabel}
            </label>
          </div>

          <div className="mt-3 flex min-w-0 max-w-full items-center gap-2 sm:hidden">
            <button
              onClick={() => setFilter("all")}
              className={[
                "min-w-0 max-w-full flex-1 rounded-xl border px-4 py-3 text-sm font-extrabold transition-colors",
                filter === "all"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
              ].join(" ")}
            >
              <span className="truncate">{labelWithCount("all")}</span>
            </button>

            <div className="shrink-0">
              <ActionMenu items={mobileFilterActions} />
            </div>
          </div>
        </div>
      </section>

      {err ? (
        <div className="box-border w-full min-w-0 max-w-full rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 shadow-sm sm:p-4">
          <div className="mb-1 font-black">{t("errors.label")}</div>
          <div className="whitespace-pre-wrap">{err}</div>
        </div>
      ) : null}

      {notes.length > 0 ? (
        <div className="box-border w-full min-w-0 max-w-full rounded-2xl border border-slate-300 bg-white p-3 shadow-sm sm:p-4">
          {notes.map((n) => (
            <div key={n} className="text-sm text-slate-700">
              • {n}
            </div>
          ))}
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div className="box-border w-full min-w-0 max-w-full rounded-2xl border border-amber-300 bg-amber-50 p-3 shadow-sm sm:p-4">
          {warnings.map((w) => (
            <div key={w} className="text-sm text-amber-900">
              • {w}
            </div>
          ))}
        </div>
      ) : null}

      <section className="box-border w-full min-w-0 max-w-full rounded-2xl border border-slate-300 bg-slate-200 p-3 shadow-md sm:p-5">
        <div className="min-w-0">
          {!isStudent ? (
            <div className="text-base font-semibold text-slate-900">
              {isParent ? t("parent.contentTitle") : t("title")}
            </div>
          ) : null}
          <div className="mt-1 text-sm text-slate-600">
            {filtered.length} {t("labels.items")}
          </div>
        </div>

        <div className="mt-4 grid min-w-0 max-w-full gap-3">
          {loading ? <div className="text-sm text-slate-600">{t("states.loadingContent")}</div> : null}

          {!loading && filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-300 bg-white p-3 text-sm text-slate-600 shadow-sm sm:p-4">
              {isStudent ? t(items.length === 0 ? "student.noOwnWork" : "student.noOwnMatches") : emptyHint}
            </div>
          ) : null}

          {!loading
            ? filtered.map((it) => {
              const key = `${it.type}:${it.id}`;
              if (it.type === "tour") return <TourContentCard key={key + it.summary.revision} tour={it.summary} uid={uid || ""}
                onDeleted={() => { invalidateRefresh(); setItems(rows => rows.filter(row => row !== it)); }} />;
              if (it.type === "learningPoster") return <LearningPosterContentCard key={`${uid}:${locale}:${key}:${it.updatedAt?.getTime()}`} poster={it} accountUid={uid || ""} />;
              const itemActions = buildActions(it);
              const familyAssignment = familyRoom ? itemActions.find((action) => action.key === "shareToSpace") : null;
              const actions = familyAssignment ? itemActions.filter((action) => action !== familyAssignment) : itemActions;
              const desktopMainActions = desktopActions(it, actions);
              const desktopExtraActions = desktopOverflowActions(it, actions);

              const title = titleForCard(it);
              const deletedAt = getDeletedAt(it);
              const mathItem = isMathContent(it);
              const mathSubtype = getMathSubtype(it);
              const mathSubtypeText = mathSubtypeLabel(mathSubtype);

              let pill: React.ReactNode = null;
              const sharingNames = usesSpaceSharingStatus(it)
                ? sharedSpaceNamesByItemKey[key] ?? []
                : [];
              const sharingPill = usesSpaceSharingStatus(it) ? (
                sharingNames.length > 0 ? (
                  <StatusPill
                    label={
                      sharingNames.length === 1
                        ? t("pills.sharedTo", { space: sharingNames[0] })
                        : t("pills.sharedToMany", {
                          space: sharingNames[0],
                          count: sharingNames.length - 1,
                        })
                    }
                    variant="green"
                  />
                ) : (
                  <StatusPill label={t("pills.notShared")} variant="gray" />
                )
              ) : null;

              const extraPill =
                it.type === "submission"
                  ? isLibraryPractice(it)
                    ? <StatusPill label={t("pills.library")} variant="gray" />
                    : isTeacherSpaceSubmission(it)
                      ? <StatusPill label={t("pills.teacherSubmission")} variant="gray" />
                      : null
                  : null;

              if (isDeletedItem(it)) {
                pill = <StatusPill label={deletedLabel} variant="amber" />;
              } else if (it.type === "lesson") {
                if (isLibraryLessonCopy(it)) {
                  pill = <StatusPill label={t("pills.library")} variant="gray" />;
                } else if (isQuizLesson(it) && !quizSourceAllowsOpenSharing(it.quizSource)) {
                  pill = <StatusPill label={safeMsg("pills.quizOpenBlocked", "Open sharing blocked")} variant="gray" />;
                } else if (isReadingTestLesson(it)) {
                  pill = <StatusPill label={t("pills.readingTest")} variant="gray" />;
                } else if (isListeningTestLesson(it) || isGrammarTestLesson(it)) {
                  pill = <StatusPill label="Beta" variant="amber" />;
                } else if (sharingPill) {
                  pill = sharingPill;
                } else if (isImageWritingLesson(it)) {
                  pill = <StatusPill label="Skriveoppgave med bilde" variant="gray" />;
                } else if (isParent) {
                  pill = <StatusPill label={t("parent.shareReady")} variant="green" />;
                } else if (isMathArchiveItem(it)) {
                  pill = <StatusPill label={t("pills.readyForPdf")} variant="green" />;
                } else {
                  const s =
                    ((it.status ?? "draft") as LessonStatus) === "published"
                      ? "published"
                      : "unpublished";
                  pill =
                    s === "published" ? (
                      <StatusPill label={t("pills.published")} variant="green" />
                    ) : (
                      <StatusPill label={t("pills.unpublished")} variant="red" />
                  );
                }
              } else if (it.type === "writingActivity") {
                pill = sharingPill;
              } else if (it.status && !isLibraryPractice(it)) {
                pill = <StatusPill label={it.status} variant="gray" />;
              }

              const metaLine = cleanMetaForCard(it);
              const authorName = authorNameFromItem(it);
              const parentMeta = isParent && it.type === "space" ? parentSpaceMeta[it.id] : null;
              const mathHint = mathItem && it.type === "lesson" ? t("math.hint") : null;

              const cardType = cardTypeLabel(it);

              return (
                <div
                  key={key}
                  className="box-border block w-full max-w-full min-w-0 rounded-2xl border border-slate-300 bg-white p-3 shadow-sm sm:p-4"
                >
                  <div className="flex min-w-0 max-w-full flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 max-w-full flex-1">
                      <div className="flex min-w-0 max-w-full items-start justify-between gap-2">
                        <div className="flex min-w-0 max-w-full flex-1 flex-wrap items-center gap-2">
                          <div className="min-w-0 max-w-full break-words text-base font-black leading-tight text-slate-900">
                            {title}
                          </div>

                          {pill}
                          {extraPill}

                          {mathItem ? (
                            <StatusPill label={t("pills.mathGenerator")} variant="amber" />
                          ) : null}

                          {mathItem && mathSubtypeText && mathSubtype !== "math" ? (
                            <StatusPill label={mathSubtypeText} variant="gray" />
                          ) : null}
                        </div>

                        <div className="shrink-0 sm:hidden">
                          <ActionMenu items={actions} />
                        </div>
                      </div>

                      <div className="mt-2 text-xs font-black uppercase tracking-wide text-slate-500">
                        {cardType}
                      </div>

                      <div className="mt-2 flex min-w-0 max-w-full flex-wrap items-center gap-2 text-xs text-slate-500">
                        {it.updatedAt ? <span>{fmtDate(it.updatedAt, locale)}</span> : null}

                        {authorName ? (
                          <>
                            <span className="opacity-60">•</span>
                            <span className="min-w-0 max-w-full break-words">
                              {t("labels.author")}: {authorName}
                            </span>
                          </>
                        ) : null}

                        {deletedAt ? (
                          <>
                            <span className="opacity-60">•</span>
                            <span>
                              {deletedAtLabel}: {fmtDate(deletedAt, locale)}
                            </span>
                          </>
                        ) : null}

                        {metaLine ? <span className="opacity-60">•</span> : null}
                        {metaLine ? <span className="min-w-0 max-w-full break-words">{metaLine}</span> : null}
                      </div>

                      {mathHint ? (
                        <div className="mt-2 text-xs font-semibold text-amber-700">{mathHint}</div>
                      ) : null}

                      {isParent && it.type === "lesson" && !isMathArchiveItem(it) ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <StatusPill label={t("parent.canShareToChildren")} variant="gray" />
                        </div>
                      ) : null}

                      {parentMeta ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <StatusPill
                            label={t("parentSpace.tasksCount", { count: parentMeta.lessonCount })}
                            variant="gray"
                          />
                          {parentMeta.activeLessonTitle ? (
                            <StatusPill
                              label={t("parentSpace.active", { title: parentMeta.activeLessonTitle })}
                              variant="gray"
                            />
                          ) : null}
                          <StatusPill
                            label={parentChildProgressLabel(parentMeta.activeSubmissionStatus)}
                            variant={parentChildProgressVariant(parentMeta.activeSubmissionStatus)}
                          />
                          {parentMeta.submittedCount > 0 ? (
                            <StatusPill
                              label={t("parentSpace.submittedCount", { count: parentMeta.submittedCount })}
                              variant="green"
                            />
                          ) : null}
                          {parentMeta.draftCount > 0 ? (
                            <StatusPill
                              label={t("parentSpace.draftCount", { count: parentMeta.draftCount })}
                              variant="amber"
                            />
                          ) : null}
                          {parentMeta.aiFeedbackCount > 0 ? (
                            <StatusPill
                              label={t("parentSpace.aiFeedbackCount", { count: parentMeta.aiFeedbackCount })}
                              variant="green"
                            />
                          ) : null}
                          {parentMeta.reviewCount > 0 ? (
                            <StatusPill
                              label={t("parentSpace.reviewCount", { count: parentMeta.reviewCount })}
                              variant="green"
                            />
                          ) : null}
                        </div>
                      ) : null}

                      {familyAssignment ? (
                        <button
                          type="button"
                          disabled={familyAssignment.disabled}
                          onClick={familyAssignment.onClick}
                          className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
                        >
                          {shareActionLabel}
                        </button>
                      ) : null}
                      <div className="mt-3 hidden flex-wrap gap-2 sm:flex">
                        {desktopMainActions.map((a) => {
                          if (a.key === "delete" || a.key === "deleteFromArchive") {
                            return (
                              <DangerButton key={a.key} onClick={a.onClick} disabled={a.disabled}>
                                {a.label}
                              </DangerButton>
                            );
                          }

                          if (a.key === "restore") {
                            return (
                              <SuccessButton key={a.key} onClick={a.onClick} disabled={a.disabled}>
                                {a.label}
                              </SuccessButton>
                            );
                          }

                          return (
                            <PrimaryButton key={a.key} onClick={a.onClick} disabled={a.disabled}>
                              {a.label}
                            </PrimaryButton>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex min-w-0 w-full justify-end sm:w-auto">
                      <div className="ml-2 hidden shrink-0 sm:block">
                        {desktopExtraActions.length > 0 ? <ActionMenu items={desktopExtraActions} /> : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
            : null}
        </div>
      </section>

      <div className="mt-2 text-sm text-slate-600">
        <Link href={`/${locale}/join`} className="mr-4 underline">
          {t("footer.joinViaCode")}
        </Link>
        <Link href={`/${locale}/tools`} className="underline">
          {t("footer.tools")}
        </Link>
      </div>

      {shareOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeShare}
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4">
              <div className="min-w-0">
                <div className="font-black text-slate-900">{safeMsg("share.title", "Share")}</div>
                <div className="truncate text-sm text-slate-600">{shareTitle}</div>
              </div>
              <button
                onClick={closeShare}
                className="rounded-xl border border-slate-300 px-3 py-2 font-black text-slate-800 hover:bg-zinc-50"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-4 p-4 sm:grid-cols-[1.15fr_0.85fr]">
              <div>
                <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm font-semibold leading-6 text-slate-800">
                  {safeMsg(
                    "share.visibilityNote",
                    "Anyone with the link can open the task. It is not added to the library."
                  )}
                </div>

                <div className="mt-4 mb-2 text-sm font-black text-slate-900">
                  {safeMsg("share.linkLabel", "Share link")}
                </div>

                <input
                  value={shareUrl}
                  readOnly
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 font-semibold text-slate-900"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <PrimaryButton onClick={copyShareUrl}>
                    {copied
                      ? safeMsg("share.copied", "Copied")
                      : safeMsg("share.copyLink", "Copy link")}
                  </PrimaryButton>

                  <GhostLink href={shareUrl} target="_blank" rel="noreferrer">
                    {safeMsg("share.openLink", "Open link")}
                  </GhostLink>
                </div>

                <div className="mt-3 text-sm text-slate-500">
                  {safeMsg(
                    "share.privacyNote",
                    "Do not share content with student names, personal information or photos of students without clarification."
                  )}
                </div>
              </div>

              <div className="grid place-items-start sm:place-items-center">
                <div className="mb-2 w-full text-left text-sm font-black text-slate-900">
                  {safeMsg("share.qrLabel", "QR code")}
                </div>
                <div className="grid h-56 w-56 place-items-center overflow-hidden rounded-2xl border border-slate-300 bg-white">
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt={safeMsg("share.qrAlt", "QR code")}
                      style={{ width: "100%", height: "100%" }}
                    />
                  ) : (
                    <div className="p-3 text-center text-sm text-slate-500">
                      {safeMsg("share.qrNotReady", "QR code is being prepared")}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
              {safeMsg("share.shareUrlLabel", "Share URL")}{" "}
              <code className="break-all">{shareUrl}</code>
            </div>
          </div>
        </div>
      ) : null}

      {publishConfirm ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closePublishConfirm}
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4">
              <div className="min-w-0">
                <div className="font-black text-slate-900">{safeMsg("publishConfirm.title", "Publish to library")}</div>
                <div className="truncate text-sm text-slate-600">{publishConfirm.title}</div>
              </div>
              <button
                onClick={closePublishConfirm}
                className="rounded-xl border border-slate-300 px-3 py-2 font-black text-slate-800 hover:bg-zinc-50"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-4 p-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                <div className="font-black">{safeMsg("publishConfirm.noticeTitle", "You are publishing publicly")}</div>
                <p className="mt-2">
                  {safeMsg(
                    "publishConfirm.noticeBody",
                    "Your name will be shown as author. Read through the content before publishing."
                  )}
                </p>
                {publishConfirm.quiz ? (
                  <p className="mt-2 font-semibold">{safeMsg("publishConfirm.quizAudience", "Can others use this quiz without knowing the participants or having read the teaching material?")}</p>
                ) : null}
              </div>

              <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold leading-6 text-slate-800">
                <input
                  type="checkbox"
                  checked={publishSigned}
                  onChange={(e) => setPublishSigned(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0"
                />
                <span>{safeMsg("publishConfirm.statement", "I confirm that I have reviewed the content.")}</span>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 p-4">
              <PrimaryButton onClick={closePublishConfirm}>
                {safeMsg("publishConfirm.cancel", "Cancel")}
              </PrimaryButton>
              <SuccessButton onClick={() => void confirmPublish()} disabled={!publishSigned}>
                {safeMsg("publishConfirm.confirm", "Publish to library")}
              </SuccessButton>
            </div>
          </div>
        </div>
      ) : null}

      {pickSpaceOpen && pickLesson ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closePickSpace}
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4">
              <div className="min-w-0">
                <div className="font-black text-slate-900">
                  {pickLesson.mode === "board"
                    ? safeMsg("shareToBoard.title", "Del til tavle")
                    : pickLesson.mode === "writing"
                      ? safeMsg("writing.shareTitle", "Tildel skriveaktivitet")
                      : isParent ? tFamily("actions.addAssignment") : t("shareToSpace.title")}
                </div>
                <div className="truncate text-sm text-slate-600">{pickLesson.title}</div>
              </div>
              <button
                onClick={closePickSpace}
                className="rounded-xl border border-slate-300 px-3 py-2 font-black text-slate-800 hover:bg-zinc-50"
              >
                ✕
              </button>
            </div>

            <div className="p-4">
              {err && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{err}</p>}
              {shareableSpaces.length === 0 ? (
                <div className="text-sm text-slate-600">{isParent ? tFamily("errors.noAvailableRooms") : t("shareToSpace.noSpaces")}</div>
              ) : (
                <div>
                  {!selectedFamilyRoomId ? <input
                    value={pickSpaceQuery}
                    onChange={(e) => {
                      setPickSpaceQuery(e.target.value);
                      setPickSpaceVisibleCount(8);
                    }}
                    className="mb-3 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-semibold outline-none focus:border-slate-500"
                    placeholder={safeMsg("shareToSpace.searchPlaceholder", "Søk etter rom...")}
                  /> : null}

                  {!isParent && pickLesson.mode !== "board" && pickLesson.mode !== "writing" ? (
                    <div
                      className={[
                        "mb-3 rounded-2xl border-2 p-4 shadow-sm transition",
                        pickLesson.audioReadingEnabled === true
                          ? "border-indigo-600 bg-indigo-100"
                          : "border-indigo-300 bg-indigo-50",
                      ].join(" ")}
                    >
                      <label className="flex cursor-pointer flex-wrap items-center gap-3">
                        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-200 text-indigo-900">
                          <Mic size={24} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-base font-black text-indigo-950">
                            {safeMsg("shareToSpace.audioReadingEnabled", "Legg til lydinnlesing")}
                          </span>
                          <span className="mt-1 block text-sm font-medium leading-5 text-indigo-900">
                            {safeMsg(
                              "shareToSpace.audioReadingHint",
                              "Eleven kan lese inn lyd før han sender til lærer."
                            )}
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          aria-label={safeMsg("shareToSpace.audioReadingEnabled", "Legg til lydinnlesing")}
                          checked={pickLesson.audioReadingEnabled === true}
                          onChange={(e) =>
                            setPickLesson((current) =>
                              current
                                ? {
                                    ...current,
                                    audioReadingEnabled: e.target.checked,
                                    audioReadingRequired: e.target.checked
                                      ? current.audioReadingRequired !== false
                                      : true,
                                  }
                                : current
                            )
                          }
                          className="peer sr-only"
                        />
                        <span
                          className={[
                            "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-indigo-700",
                            pickLesson.audioReadingEnabled === true
                              ? "border-indigo-700 bg-indigo-700"
                              : "border-slate-500 bg-slate-500",
                          ].join(" ")}
                          aria-hidden="true"
                        >
                          <span className={[
                            "absolute h-6 w-6 rounded-full bg-white shadow transition-transform",
                            pickLesson.audioReadingEnabled === true ? "translate-x-6" : "translate-x-0.5",
                          ].join(" ")} />
                        </span>
                        <span aria-hidden="true" className="w-6 text-sm font-black text-indigo-950">
                          {pickLesson.audioReadingEnabled === true
                            ? safeMsg("shareToSpace.on", "På")
                            : safeMsg("shareToSpace.off", "Av")}
                        </span>
                      </label>

                      {pickLesson.audioReadingEnabled === true ? (
                        <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-3 py-2">
                          <span className="text-sm font-bold text-slate-800">
                            {safeMsg(
                              "shareToSpace.audioReadingRequired",
                              "Krev lydopptak før innsending"
                            )}
                          </span>
                          <input
                            type="checkbox"
                            checked={pickLesson.audioReadingRequired !== false}
                            onChange={(e) =>
                              setPickLesson((current) =>
                                current
                                  ? { ...current, audioReadingRequired: e.target.checked }
                                  : current
                              )
                            }
                            className="peer sr-only"
                          />
                          <span
                            className={[
                              "inline-flex h-7 min-w-14 items-center justify-center rounded-full border px-2 text-xs font-black peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-700",
                              pickLesson.audioReadingRequired !== false
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-slate-300 bg-white text-slate-600",
                            ].join(" ")}
                          >
                            {pickLesson.audioReadingRequired !== false
                              ? safeMsg("shareToSpace.on", "På")
                              : safeMsg("shareToSpace.off", "Av")}
                          </span>
                        </label>
                      ) : null}
                    </div>
                  ) : null}

                  {filteredPickSpaces.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm font-semibold text-slate-600">
                      {safeMsg("shareToSpace.noMatches", "Ingen rom matcher søket.")}
                    </div>
                  ) : (
                    <div className="max-h-[440px] overflow-y-auto pr-1">
                      <div className="grid gap-2">
                        {visiblePickSpaces.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            disabled={!!busyByKey[`shareToSpace:${s.id}:${pickLesson.sourceType}:${pickLesson.sourceId}`]}
                            onClick={() => assignLessonToSpace(s.id)}
                            className="rounded-2xl border border-slate-300 bg-white p-4 text-left font-black text-slate-900 hover:bg-zinc-50 disabled:opacity-60"
                          >
                            {selectedFamilyRoomId ? tFamily("actions.assignToRoom", { room: s.title }) : (s.title || t("titles.space")).trim() || t("titles.space")}
                            <div className="mt-1 text-xs font-semibold text-slate-500">
                              {(s.meta?.join(" · ") ?? "").trim()}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredPickSpaces.length > visiblePickSpaces.length ? (
                    <button
                      type="button"
                      onClick={() => setPickSpaceVisibleCount((current) => current + 8)}
                      className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-black text-slate-800 hover:bg-zinc-50"
                    >
                      {safeMsg("shareToSpace.showMore", "Vis flere")}
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
              {isParent ? tFamily("activeFamilyRoomsOnly") : t("shareToSpace.activeSpacesOnly")}
            </div>
          </div>
        </div>
      ) : null}
    </>
  ) : null;

  return (
    <main className="mx-auto box-border w-full max-w-5xl min-w-0 space-y-3 sm:space-y-4">
      <header className={`box-border w-full min-w-0 max-w-full rounded-2xl border p-3 shadow-sm sm:p-5 ${isParent ? "border-emerald-200 bg-emerald-50" : "border-slate-300 bg-slate-50"}`}>
        <h1 className="m-0 break-words text-2xl font-semibold text-slate-900">
          {familyRoom ? tFamily("chooseAssignment.title", { room: familyRoom.title }) : isParent ? t("parent.title") : t("title")}
        </h1>
        {!isStudent ? (
          <p className="mt-2 break-words text-sm text-slate-600">
            {familyRoom ? tFamily("chooseAssignment.description") : isParent ? t("parent.subtitle") : t("subtitle")}
          </p>
        ) : null}
        {familyRoom ? (
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-emerald-900">
            <Link href={`/${locale}/parent/spaces/${familyRoom.id}`} className="underline underline-offset-4">{tFamily("chooseAssignment.back")}</Link>
            <Link href={`/${locale}/tools`} className="underline underline-offset-4">{tFamily("chooseAssignment.create")}</Link>
            <Link href={`/${locale}/321lessons`} className="underline underline-offset-4">{tFamily("chooseAssignment.library")}</Link>
          </div>
        ) : null}
      </header>
      {isStudent ? (
        <StudentContentAssignments uid={uid} isAnonymous={isAnon} hasOwnWork={hasOwnWork} returnRoomId={searchParams.get("room")} />
      ) : null}
      {ownContent}
    </main>
  );
}
