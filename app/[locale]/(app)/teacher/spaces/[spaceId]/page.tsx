// app/[locale]/(app)/teacher/spaces/[spaceId]/page.tsx
"use client";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ExploreSpaceLink } from "@/components/explore/ExploreSpaceLink";
import { Eye } from "lucide-react";
import AuthGate from "@/components/AuthGate";
import { useUserProfile } from "@/lib/useUserProfile";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  doc,
  getDocFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import type { SpaceDoc } from "@/lib/spacesClient";
import { isSpaceTeachingMember } from "@/lib/security/spaceAccess";
import SpaceAdministration from "@/components/SpaceAdministration";
import { isSpaceRoomArchived } from "@/lib/spaceRoomClosure";
import { activeTeacherSchoolId, canReviewRoomAccountRequests, supportsRoomAccountRequests, teacherSpaceArea } from "@/lib/teacherSpaceArea";
import { useTeacherSpaceSchoolLookup } from "@/lib/useTeacherSpaceSchool";
import { isPodcastWorkshopType } from "@/lib/podcastWorkshop";
import { useLocale, useTranslations } from "next-intl";

type AccessState = "checking" | "allowed" | "denied";
type SourceType = "myContent" | "library";

type AssignmentDoc = {
  status: "active" | "archived";
  sourceType: SourceType;
  sourceId: string;
  title: string;
  level?: string;
  language?: string;
  createdAt?: unknown;
  assignedAt?: unknown;
  assignedByUid?: string;
  updatedAt?: unknown;
  studentMessage?: string;
  studentMessageUpdatedAt?: unknown;
  dueAt?: unknown;
  lessonType?: string;
  taskType?: string;
  contentType?: string;
  podcastWorkshopConfig?: unknown;
};

type AssignmentRow = { id: string; data: AssignmentDoc };

type WritingActivityDoc = {
  status: "assigned" | "archived" | "draft";
  title: string;
  genre?: string;
  level?: string;
  language?: string;
  theme?: string | null;
  progression?: string;
  aiPolicy?: { enabled?: boolean; maxUsesTotal?: number };
  assignedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

type WritingActivityRow = { id: string; data: WritingActivityDoc };

type SpaceTaskItem =
  | { kind: "assignment"; id: string; data: AssignmentDoc }
  | { kind: "writing"; id: string; data: WritingActivityDoc };

type SubmissionData = { createdAt?: unknown; status?: unknown };

type SpaceDocSafe = SpaceDoc & {
  ownerId?: unknown;
  code?: unknown;
  isOpen?: unknown;
  title?: unknown;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function readIsAdmin(profile: unknown): boolean {
  if (!isRecord(profile)) return false;
  const roles = profile["roles"];
  if (!isRecord(roles)) return false;
  return roles["admin"] === true;
}



function getErrorInfo(err: unknown): { code?: string; message: string } {
  if (err instanceof Error) return { message: err.message };
  if (typeof err === "string") return { message: err };
  if (err && typeof err === "object") {
    const code = "code" in err ? (err as { code?: unknown }).code : undefined;
    const message = "message" in err ? (err as { message?: unknown }).message : undefined;
    return {
      code: typeof code === "string" ? code : undefined,
      message: typeof message === "string" ? message : JSON.stringify(err),
    };
  }
  return { message: String(err) };
}

function formatMaybeDate(v: unknown) {
  try {
    if (!v) return "";
    const d: Date | null =
      v instanceof Date
        ? v
        : isRecord(v) && typeof v["toDate"] === "function"
          ? (v as { toDate: () => Date }).toDate()
          : v instanceof Timestamp
            ? v.toDate()
            : null;
    return d ? d.toLocaleString() : "";
  } catch {
    return "";
  }
}

function toMillisAny(v: unknown) {
  try {
    if (!v) return 0;
    if (typeof v === "number" && Number.isFinite(v)) return v;
    const d: Date | null =
      v instanceof Date
        ? v
        : isRecord(v) && typeof v["toDate"] === "function"
          ? (v as { toDate: () => Date }).toDate()
          : v instanceof Timestamp
            ? v.toDate()
            : null;
    return d ? d.getTime() : 0;
  } catch {
    return 0;
  }
}

function isReviewedStatus(statusRaw: unknown): boolean {
  const s = typeof statusRaw === "string" ? statusRaw.toLowerCase().trim() : "";
  return s === "reviewed" || s === "approved" || s === "ok" || s === "needs_work" || s === "needswork" || s === "need_work";
}

function isVisibleSubmissionStatus(statusRaw: unknown): boolean {
  const s = typeof statusRaw === "string" ? statusRaw.toLowerCase().trim() : "";
  return s !== "draft";
}

function isPodcastWorkshopAssignment(assignment: AssignmentDoc): boolean {
  return (
    isPodcastWorkshopType(assignment.lessonType) ||
    isPodcastWorkshopType(assignment.taskType) ||
    isPodcastWorkshopType(assignment.contentType) ||
    !!assignment.podcastWorkshopConfig
  );
}

function withLocale(locale: string, href: string): string {
  if (/^https?:\/\//i.test(href)) return href;
  if (!href.startsWith("/")) return href;

  const seg = href.split("/")[1];
  if (seg === "en" || seg === "no" || seg === "pt") return href;

  if (href === "/") return `/${locale}`;
  return `/${locale}${href}`;
}

export default function TeacherSpaceDetailPage() {
  return (
    <AuthGate>
      <SpaceForCurrentAccount />
    </AuthGate>
  );
}

function SpaceForCurrentAccount() {
  const account = useUserProfile();
  const { spaceId } = useParams<{ spaceId: string }>();
  return <Inner key={`${account.user?.uid}:${spaceId}`} spaceId={spaceId} {...account} />;
}

function Inner({ spaceId, user, profile, loading }: ReturnType<typeof useUserProfile> & { spaceId: string }) {
  const t = useTranslations("spaceDetail");
  const tCommon = useTranslations("common");
  const tSpaces = useTranslations("spaces");
  const locale = useLocale();

  const router = useRouter();
  const uid = user?.uid;

  const isAdmin = useMemo(() => readIsAdmin(profile), [profile]);
  const canOperateSpace = accessAllowedGuard(uid);

  const [room, setRoom] = useState<{ space: SpaceDocSafe | null; error?: "notMember" | "verifyFailed" } | null>(null);
  const space = room?.space ?? null;
  const isSpaceOwnerNow = Boolean(uid && getSpaceOwnerUid(space) === uid);
  const canManageMembers = Boolean(uid && (isSpaceOwnerNow || isAdmin || profile?.role === "admin"));
  const roomArchived = isSpaceRoomArchived(space);
  const schoolId = typeof space?.schoolId === "string" ? space.schoolId.trim() || null : null;
  const { school: schoolPolicy } = useTeacherSpaceSchoolLookup(
    user, canManageMembers && !roomArchived && !space?.deletedAt ? schoolId : null,
  );
  const showAccountRequests = Boolean(space && isSpaceOwnerNow && supportsRoomAccountRequests(space)
    && canReviewRoomAccountRequests(schoolId, profile));
  const showCodeRequests = !schoolId || schoolPolicy?.allowPupilCodeAccess === true;
  const [spaceStaffRole, setSpaceStaffRole] = useState<string | null>(null);

  const [access, setAccess] = useState<AccessState>("checking");
  const [accessReason, setAccessReason] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [assignmentListFailed, setAssignmentListFailed] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  const [writingActivities, setWritingActivities] = useState<WritingActivityRow[]>([]);
  const [writingErr, setWritingErr] = useState<string | null>(null);

  const [messageDrafts, setMessageDrafts] = useState<Record<string, string>>({});
  const [messageSavingId, setMessageSavingId] = useState<string | null>(null);

  const [subSummaryByAssignment, setSubSummaryByAssignment] = useState<Record<string, { total: number; newCount: number }>>({});
  const [subSummaryErrByAssignment, setSubSummaryErrByAssignment] = useState<Record<string, string | null>>({});
  const [subSummaryUnsubByAssignment, setSubSummaryUnsubByAssignment] = useState<Record<string, Unsubscribe>>({});

  useEffect(() => {
    if (loading || !uid || auth.currentUser?.uid !== uid) return;
    return onSnapshot(doc(db, "spaces", spaceId), { includeMetadataChanges: true }, (snap) => {
      if (auth.currentUser?.uid !== uid || snap.metadata.fromCache) return;
      setRoom({ space: snap.exists() ? snap.data() as SpaceDocSafe : null });
    }, error => {
      if (auth.currentUser?.uid !== uid) return;
      setRoom({ space: null, error: error.code === "permission-denied" ? "notMember" : "verifyFailed" });
    });
  }, [loading, spaceId, uid]);

  useEffect(() => {
    let alive = true;

    const run = async () => {
      if (loading) return;

      if (!uid) {
        if (!alive) return;
        setAccess("denied");
        setAccessReason(t("access.mustBeSignedIn"));
        return;
      }

      if (!space || auth.currentUser?.uid !== uid) return;

      setAccess("checking");
      setAccessReason("");

      try {
        if (isAdmin) {
          if (!alive) return;
          setSpaceStaffRole(null);
          setAccess("allowed");
          return;
        }

        if (getSpaceOwnerUid(space) === uid) {
          if (!alive) return;
          setSpaceStaffRole(null);
          setAccess("allowed");
          return;
        }

        const ms = await getDocFromServer(doc(db, "spaceMembers", `${spaceId}_${uid}`));
        if (!alive || auth.currentUser?.uid !== uid) return;

        if (ms.exists() && isSpaceTeachingMember(ms.data())) {
          const member = ms.data() as { role?: unknown; staffRole?: unknown };
          setSpaceStaffRole(
            typeof member.staffRole === "string"
              ? member.staffRole
              : typeof member.role === "string"
                ? member.role
                : null
          );
          setAccess("allowed");
        } else {
          setSpaceStaffRole(null);
          setAccess("denied");
          setAccessReason(t("access.notMember"));
        }
      } catch {
        if (!alive || auth.currentUser?.uid !== uid) return;
        setAccess("denied");
        setAccessReason(t("access.verifyFailed"));
      }
    };

    run();
    return () => {
      alive = false;
    };
  }, [loading, uid, isAdmin, spaceId, space, t]);

  const canReadTasks = access === "allowed" && Boolean(space) && !loading;

  useEffect(() => {
    if (!canReadTasks || !uid || auth.currentUser?.uid !== uid) return;

    const qy = query(collection(db, "spaces", spaceId, "lessons"), orderBy("assignedAt", "desc"));
    return onSnapshot(qy, (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const next: AssignmentRow[] = snap.docs.map((d) => ({
        id: d.id,
        data: (d.data() as AssignmentDoc) ?? ({} as AssignmentDoc),
      }));

      setAssignments(next);
      setAssignmentListFailed(false);

      setMessageDrafts((current) => {
        const copy = { ...current };
        for (const row of next) {
          if (!(row.id in copy)) copy[row.id] = row.data.studentMessage ?? "";
        }
        return copy;
      });
    }, () => {
      if (auth.currentUser?.uid !== uid) return;
      setAssignments([]);
      setAssignmentListFailed(true);
    });
  }, [canReadTasks, spaceId, uid]);

  useEffect(() => {
    if (!canReadTasks || !uid || auth.currentUser?.uid !== uid) return;

    const qy = query(collection(db, "spaces", spaceId, "writingActivities"), orderBy("assignedAt", "desc"));
    return onSnapshot(
      qy,
      (snap) => {
        if (auth.currentUser?.uid !== uid) return;
        const next: WritingActivityRow[] = snap.docs.map((d) => ({
          id: d.id,
          data: (d.data() as WritingActivityDoc) ?? ({} as WritingActivityDoc),
        }));

        setWritingActivities(next);
        setWritingErr(null);
      },
      () => {
        if (auth.currentUser?.uid !== uid) return;
        setWritingActivities([]);
        setWritingErr(t("writingStation.readFailed"));
      }
    );
  }, [canReadTasks, spaceId, t, uid]);

  const visibleAssignments = useMemo(
    () => (showArchived ? assignments : assignments.filter((a) => a.data.status !== "archived")),
    [assignments, showArchived]
  );

  const visibleWritingActivities = useMemo(
    () => (
      showArchived
        ? writingActivities
        : writingActivities.filter((a) => a.data.status !== "archived")
    ),
    [showArchived, writingActivities]
  );

  const visibleSpaceTasks = useMemo<SpaceTaskItem[]>(() => {
    const items: SpaceTaskItem[] = [
      ...visibleAssignments.map((assignment) => ({ kind: "assignment" as const, ...assignment })),
      ...visibleWritingActivities.map((activity) => ({ kind: "writing" as const, ...activity })),
    ];

    return items.sort((a, b) => {
      const dateOf = (item: SpaceTaskItem) =>
        item.kind === "assignment"
          ? toMillisAny(item.data.assignedAt || item.data.createdAt || item.data.updatedAt)
          : toMillisAny(item.data.assignedAt || item.data.createdAt || item.data.updatedAt);

      return dateOf(b) - dateOf(a);
    });
  }, [visibleAssignments, visibleWritingActivities]);

  useEffect(() => {
    if (!canReadTasks || !uid || auth.currentUser?.uid !== uid) return;

    const visibleIds = new Set(visibleAssignments.map((a) => a.id));

    Object.entries(subSummaryUnsubByAssignment).forEach(([assignmentId, unsub]) => {
      if (!visibleIds.has(assignmentId)) {
        try {
          unsub();
        } catch {
          // ignore
        }
        setSubSummaryUnsubByAssignment((m) => {
          const copy = { ...m };
          delete copy[assignmentId];
          return copy;
        });
      }
    });

    visibleAssignments.forEach((a) => {
      if (subSummaryUnsubByAssignment[a.id]) return;

      setSubSummaryErrByAssignment((m) => ({ ...m, [a.id]: null }));

      const qy = query(
        collection(db, "spaces", spaceId, "lessons", a.id, "submissions"),
        orderBy("createdAt", "desc"),
        limit(200)
      );

      const unsub = onSnapshot(
        qy,
        (snap) => {
          if (auth.currentUser?.uid !== uid) return;
          let newCount = 0;
          let total = 0;
          const includeDrafts = isPodcastWorkshopAssignment(a.data);
          snap.docs.forEach((d) => {
            const data = (d.data() as SubmissionData) ?? {};
            if (!includeDrafts && !isVisibleSubmissionStatus(data.status)) return;
            total += 1;
            if (!isReviewedStatus(data.status)) newCount += 1;
          });

          setSubSummaryByAssignment((m) => ({ ...m, [a.id]: { total, newCount } }));
        },
        (err: unknown) => {
          if (auth.currentUser?.uid !== uid) return;
          const info = getErrorInfo(err);
          setSubSummaryErrByAssignment((m) => ({
            ...m,
            [a.id]: info.message || t("errors.readSubmissionsFailed"),
          }));
        }
      );

      setSubSummaryUnsubByAssignment((m) => ({ ...m, [a.id]: unsub }));
    });
  }, [canReadTasks, spaceId, visibleAssignments, subSummaryUnsubByAssignment, t, uid]);

  useEffect(() => {
    return () => {
      Object.values(subSummaryUnsubByAssignment).forEach((u) => {
        try {
          u();
        } catch {
          // ignore
        }
      });
    };
  }, [subSummaryUnsubByAssignment]);

  async function saveStudentMessage(assignmentId: string) {
    setSaveErr(null);

    if (access !== "allowed") {
      setSaveErr(t("errors.noManageAccess"));
      return;
    }

    if (!canManage) {
      setSaveErr(t("errors.noManageAccess"));
      return;
    }

    const text = (messageDrafts[assignmentId] ?? "").trim();

    setMessageSavingId(assignmentId);
    try {
      await updateDoc(doc(db, "spaces", spaceId, "lessons", assignmentId), {
        studentMessage: text,
        studentMessageUpdatedAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    } catch (e: unknown) {
      setSaveErr(getErrorInfo(e).message || t("errors.updateAssignmentFailed"));
    } finally {
      setMessageSavingId(null);
    }
  }

  async function setAssignmentStatus(assignmentId: string, status: "active" | "archived") {
    setSaveErr(null);

    if (access !== "allowed") {
      setSaveErr(t("errors.noManageAccess"));
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "spaces", spaceId, "lessons", assignmentId), {
        status,
        updatedAt: Timestamp.now(),
      });
    } catch (e: unknown) {
      setSaveErr(getErrorInfo(e).message || t("errors.updateAssignmentFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function setWritingActivityStatus(activityId: string, status: "assigned" | "archived") {
    setSaveErr(null);

    if (access !== "allowed" || !canManage) {
      setSaveErr(t("errors.noManageAccess"));
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "spaces", spaceId, "writingActivities", activityId), {
        status,
        updatedAt: Timestamp.now(),
      });
    } catch (e: unknown) {
      setSaveErr(getErrorInfo(e).message || t("writingStation.updateFailed"));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !room) return <div className="w-full py-4 text-sm text-slate-600">{tCommon("loading")}</div>;

  if (space && access === "checking") {
    return (
      <div className="mx-auto w-full max-w-5xl min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 break-words text-2xl font-semibold text-slate-900">{t("checking.title")}</h1>
            <div className="mt-1 break-words text-sm text-slate-600">{t("checking.subtitle")}</div>
          </div>
          <Link
            className="text-sm font-medium text-slate-700 underline underline-offset-4"
            href={withLocale(locale, "/teacher/spaces")}
          >
            {t("actions.back")}
          </Link>
        </div>
      </div>
    );
  }

  if (access === "denied" || !space) {
    return (
      <div className="mx-auto w-full max-w-5xl min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 break-words text-2xl font-semibold text-slate-900">{t("denied.title")}</h1>
            <div className="mt-2 break-words text-sm text-slate-600">{room.error ? t(`access.${room.error}`) : accessReason || t("denied.subtitle")}</div>
            <div className="mt-2 break-words text-sm text-slate-600">{t("denied.hint")}</div>
          </div>
          <Link
            className="text-sm font-medium text-slate-700 underline underline-offset-4"
            href={withLocale(locale, "/teacher/spaces")}
          >
            {t("actions.back")}
          </Link>
        </div>
      </div>
    );
  }

  const canControlSpace = access === "allowed" && Boolean(user?.uid) && (isAdmin || isSpaceOwnerNow);
  const canManage =
    !roomArchived && access === "allowed" &&
    Boolean(user?.uid) &&
    canOperateSpace &&
    (isAdmin ||
      isSpaceOwnerNow ||
      spaceStaffRole === "co_teacher" ||
      spaceStaffRole === "substitute" ||
      spaceStaffRole === "teacher");

  if (space.deletedAt) return <div className="mx-auto max-w-5xl space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <h1 className="text-xl font-bold">{tSpaces("deletion.deleted")}</h1>
    <Link href={`/${locale}/teacher/spaces`} className="text-sm font-semibold text-emerald-700 underline">{t("actions.back")}</Link>
  </div>;

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-3 sm:space-y-4">
      <SpaceAdministration key={spaceId} spaceId={spaceId} space={space}
        area={teacherSpaceArea(space.schoolId, activeTeacherSchoolId(profile))}
        user={user} canControl={canControlSpace} canManageMembers={canManageMembers}
        canSetLessonAiFeedbackPolicy={isAdmin} isOwner={isSpaceOwnerNow}
        showAccountRequests={showAccountRequests} showCodeRequests={showCodeRequests} />

      {saveErr && (
        <div role="alert" className="w-full min-w-0 rounded-2xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {saveErr}
        </div>
      )}

      {canReadTasks && <ExploreSpaceLink locale={locale} spaceId={spaceId} />}
      <section aria-labelledby="space-assignments-heading" className="min-w-0 rounded-2xl border border-solid border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="space-assignments-heading" className="m-0 text-lg font-semibold text-slate-950">
            {t("assignments.title")} <span className="font-normal text-slate-600">({visibleSpaceTasks.length})</span>
          </h2>

          <label
            className={[
              "inline-flex min-h-[42px] select-none items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold",
              showArchived
                ? "border-amber-500 bg-amber-100 text-amber-950 shadow-sm ring-2 ring-amber-300"
                : "border-slate-300 bg-white text-slate-800",
            ].join(" ")}
          >
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-amber-600"
            />
            <span>{t("assignments.showArchived")}</span>
          </label>
        </div>

        {assignmentListFailed && <p role="alert" className="text-sm text-red-700">{t("errors.readAssignmentsFailed")}</p>}
        {writingErr ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {writingErr}
          </div>
        ) : null}

        <div className="mt-4 grid min-w-0 gap-3">
          {visibleSpaceTasks.length === 0 ? (
            <div className="rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-600 sm:p-4">
              {t.rich("assignments.emptyHtml", { b: (chunks) => <b>{chunks}</b> })}
            </div>
          ) : (
            visibleSpaceTasks.map((item) => {
              if (item.kind === "writing") {
                const assignedAt = formatMaybeDate(item.data.assignedAt || item.data.createdAt);
                const status = item.data.status ?? "assigned";

                return (
                  <div key={`writing-${item.id}`} className="min-w-0 rounded-xl border border-slate-300 bg-white p-3 shadow-sm sm:p-4">
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <div className="break-words font-semibold text-slate-900">
                          {item.data.title || t("writingStation.fallbackTitle")}
                        </div>

                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          {t("badges.writing")}
                        </span>

                        {status === "archived" ? (
                          <span className="rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                            {t("badges.archived")}
                          </span>
                        ) : (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                            {t("writingStation.badges.assigned")}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 break-words text-sm text-slate-600">
                        {item.data.genre || t("writingStation.genre.story")}
                        {item.data.level ? ` · ${item.data.level}` : ""}
                        {item.data.language ? ` · ${item.data.language}` : ""}
                        {item.data.theme ? ` · ${item.data.theme}` : ""}
                        {assignedAt ? ` · ${assignedAt}` : ""}
                      </div>

                      <div className="mt-2 text-xs text-slate-500">
                        {item.data.aiPolicy?.enabled === false
                          ? t("writingStation.ai.off")
                          : t("writingStation.ai.on", {
                            n: item.data.aiPolicy?.maxUsesTotal ?? 20,
                          })}
                      </div>

                      <div className="mt-4 grid w-full min-w-0 grid-cols-1 gap-2 lg:grid-cols-3">
                        {roomArchived ? null : status !== "archived" ? (
                          <button
                            type="button"
                            onClick={() => setWritingActivityStatus(item.id, "archived")}
                            disabled={saving || !canManage}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                          >
                            {t("actions.archive")}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setWritingActivityStatus(item.id, "assigned")}
                            disabled={saving || !canManage}
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                          >
                            {t("actions.restore")}
                          </button>
                        )}

                        <Link
                          href={withLocale(locale, `/student/spaces/${spaceId}/writing/${item.id}?preview=teacher`)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          {t("actions.studentView")}
                        </Link>

                        <button
                          type="button"
                          onClick={() => router.push(withLocale(locale, `/teacher/spaces/${spaceId}/writing/${item.id}`))}
                          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                          {t("writingStation.actions.submissions")}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const a = item;
              const assignedAt = formatMaybeDate(a.data.assignedAt || a.data.createdAt);
              const status = a.data.status ?? "active";
              const sourceLabel = a.data.sourceType === "library" ? t("labels.library") : t("labels.myContent");

              const summary = subSummaryByAssignment[a.id] ?? { total: 0, newCount: 0 };
              const sumErr = subSummaryErrByAssignment[a.id] ?? null;

              const allReviewed = summary.total > 0 && summary.newCount === 0;
              const hasNew = summary.newCount > 0;
              const currentMessage = messageDrafts[a.id] ?? a.data.studentMessage ?? "";
              const messageSaved = currentMessage.trim() === (a.data.studentMessage ?? "").trim();

              return (
                <div key={a.id} className="min-w-0 rounded-xl border border-slate-300 bg-white p-3 shadow-sm sm:p-4">
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <div className="break-words font-semibold text-slate-900">
                        {a.data.title || t("fallback.untitledTask")}
                      </div>

                      {status === "archived" && (
                        <span className="rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                          {t("badges.archived")}
                        </span>
                      )}

                      {!sumErr ? (
                        <>
                          {summary.total === 0 ? (
                            <span className="rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                              {t("badges.noSubmissions")}
                            </span>
                          ) : allReviewed ? (
                            <span className="rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-800">
                              {t("badges.allReviewed")}
                            </span>
                          ) : hasNew ? (
                            <span className="rounded-full border border-yellow-200 bg-yellow-50 px-2 py-0.5 text-xs font-medium text-yellow-900">
                              {t("badges.newCount", { n: summary.newCount })}
                            </span>
                          ) : (
                            <span className="rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                              {t("badges.submissionsCount", { n: summary.total })}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs text-red-700">
                          {t("badges.submissionsError")}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 break-words text-sm text-slate-600">
                      {sourceLabel}
                      {a.data.level ? ` · ${a.data.level}` : ""}
                      {a.data.language ? ` · ${a.data.language}` : ""}
                      {assignedAt ? ` · ${assignedAt}` : ""}
                    </div>

                    <div className="mt-4 grid w-full min-w-0 grid-cols-1 gap-2 lg:grid-cols-3">
                      {roomArchived ? null : status !== "archived" ? (
                        <button
                          type="button"
                          onClick={() => setAssignmentStatus(a.id, "archived")}
                          disabled={saving || !canManage}
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {t("actions.archive")}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAssignmentStatus(a.id, "active")}
                          disabled={saving || !canManage}
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {t("actions.restore")}
                        </button>
                      )}

                      <Link
                        href={withLocale(locale, `/student/spaces/${spaceId}/assignments/${a.id}?preview=teacher`)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        {t("actions.studentView")}
                      </Link>

                      <button
                        type="button"
                        onClick={() => router.push(withLocale(locale, `/teacher/spaces/${spaceId}/lessons/${a.id}`))}
                        className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                      >
                        {t("actions.submissions")}
                      </button>
                    </div>

                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
                        <div>
                          <label className="block text-sm font-semibold text-amber-950">
                            {t("studentMessage.label")}
                          </label>

                          <textarea
                            value={currentMessage}
                            onChange={(e) =>
                              setMessageDrafts((m) => ({
                                ...m,
                                [a.id]: e.target.value,
                              }))
                            }
                            disabled={!canManage || status === "archived"}
                            rows={3}
                            placeholder={t("studentMessage.placeholder")}
                            className="mt-2 w-full resize-y rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-amber-950">
                            {t("due.label")}
                          </label>

                          <input
                            type="datetime-local"
                            value={
                              a.data.dueAt && typeof a.data.dueAt === "object" && "toDate" in a.data.dueAt
                                ? new Date((a.data.dueAt as { toDate: () => Date }).toDate()).toISOString().slice(0, 16)
                                : ""
                            }
                            onChange={async (e) => {
                              const val = e.target.value;

                              if (!val) {
                                await updateDoc(doc(db, "spaces", spaceId, "lessons", a.id), {
                                  dueAt: null,
                                  updatedAt: Timestamp.now(),
                                });
                                return;
                              }

                              const date = new Date(val);

                              await updateDoc(doc(db, "spaces", spaceId, "lessons", a.id), {
                                dueAt: Timestamp.fromDate(date),
                                updatedAt: Timestamp.now(),
                              });
                            }}
                            disabled={!canManage || status === "archived"}
                            className="mt-2 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        {!roomArchived ? (
                          <span className="mr-auto text-xs text-amber-900">
                            {messageSaved ? t("studentMessage.editHint") : t("studentMessage.unsavedHint")}
                          </span>
                        ) : null}

                        {a.data.studentMessageUpdatedAt ? (
                          <span className="text-xs text-amber-900">
                            {t("studentMessage.lastSaved")}: {formatMaybeDate(a.data.studentMessageUpdatedAt)}
                          </span>
                        ) : null}

                        {!roomArchived ? <button
                          type="button"
                          onClick={() => saveStudentMessage(a.id)}
                          disabled={!canManage || status === "archived" || messageSavingId === a.id || messageSaved}
                          className={[
                            "rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50",
                            messageSaved
                              ? "border border-amber-300 bg-white text-amber-900"
                              : "bg-amber-600 text-white hover:bg-amber-700",
                          ].join(" ")}
                        >
                          {messageSavingId === a.id
                            ? t("studentMessage.saving")
                            : messageSaved
                              ? t("studentMessage.saved")
                              : t("studentMessage.save")}
                        </button> : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

function accessAllowedGuard(uid: string | undefined | null): boolean {
  return !!uid;
}
