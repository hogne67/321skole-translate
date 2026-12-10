"use client";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";
import { isAccountSpacePupil, isActiveSpaceCoTeacher, isActiveSpaceMember } from "@/lib/security/spaceAccess";

import type { User } from "firebase/auth";
import Link from "next/link";
import { ArrowLeft, ChevronDown, KeyRound, Plus, Printer, UserRoundPlus } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import TeacherPupilPicker from "@/components/TeacherPupilPicker";
import SchoolSpacePupilCard, { SchoolPupilNameFields } from "@/components/SchoolSpacePupilCard";
import SchoolRoomAccountInvitations from "@/components/SchoolRoomAccountInvitations";
import PrivateTeacherPupilCode from "@/components/PrivateTeacherPupilCode";
import SpaceAccessRequests, { type SpaceAccessRequest, type SpaceAccessRequestStatus } from "@/components/SpaceAccessRequests";
import SpacePendingAdmissionBadge from "@/components/SpacePendingAdmissionBadge";
import SpacePupilAccessChoice from "@/components/SpacePupilAccessChoice";
import SpaceRoomClosedNotice from "@/components/SpaceRoomClosedNotice";
import { useSpaceRoomState } from "@/lib/useSpaceRoomClosed";
import { useUserProfile } from "@/lib/useUserProfile";
import { useTeacherSpaceSchoolLookup } from "@/lib/useTeacherSpaceSchool";
import { activeTeacherSchoolId, canReviewRoomAccountRequests, supportsRoomAccountRequests, teacherSpaceArea } from "@/lib/teacherSpaceArea";
import { canAccessSchoolAdmin } from "@/lib/schools/access";
import { auth, db } from "@/lib/firebase";
import { printPupilCodeCard } from "@/lib/printPupilCodeCard";
import { getSpaceJoinCode } from "@/lib/spaceCode";
import { privatePupilCodeVisible } from "@/lib/privatePupilCodeConfig";
import { collection, doc, getDoc, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { useLocale, useTranslations } from "next-intl";

type MemberData = {
  spaceId?: string;
  userId?: string;
  uid?: string;
  participantId?: string;
  displayName?: string;
  email?: string;
  role?: string;
  staffRole?: string;
  archived?: boolean;
  active?: boolean;
  status?: string;
  isAnon?: boolean;
  studentCode?: string;
  studentCodeKey?: string;
  schoolPupilId?: string;
  schoolPupilRegistration?: boolean;
  schoolPupilAccountUid?: string;
  substituteExpiresAt?: unknown;
  approvalExpiresAt?: unknown;
  createdAt?: unknown;
};

type MemberRow = {
  id: string;
  data: MemberData;
  deviceCount?: number;
  accountMemberId?: string;
};

type PupilCodeConfirmation = { spaceId: string; uid: string } & (
  | { kind: "school"; view: "add" | "members"; code: string; commonCodeReady?: boolean; displayName?: string }
  | { kind: "private"; view: "add"; memberId: string; displayName: string }
);

const emptyMemberRows: MemberRow[] = [];

const actionClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton = `${actionClass} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
const primaryButton = `${actionClass} border-emerald-800 bg-emerald-800 text-white hover:bg-emerald-900`;
const dangerButton = `${actionClass} border-red-200 bg-white text-red-700 hover:bg-red-50`;
const fieldClass = "box-border min-h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-sky-700";
const disclosureClass = "flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 [&::-webkit-details-marker]:hidden";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function hasToDate(v: unknown): v is { toDate: () => Date } {
  return isRecord(v) && typeof (v as { toDate?: unknown }).toDate === "function";
}

function asDate(v: unknown): Date | null {
  if (!v) return null;
  if (hasToDate(v)) return v.toDate();
  return null;
}

function safeString(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function memberRole(row: MemberRow): string {
  return String(row.data.staffRole || row.data.role || "member");
}

function memberUid(row: MemberRow): string {
  return String(row.data.userId ?? row.data.uid ?? "");
}

function memberCreatedMillis(row: MemberRow): number {
  return asDate(row.data.createdAt)?.getTime() ?? 0;
}

function memberGroupKey(row: MemberRow): string {
  const role = memberRole(row);
  if (role !== "student") return `doc:${row.id}`;

  const participantId = safeString(row.data.participantId);
  if (participantId) return `participant:${participantId}`;

  const studentCodeKey = safeString(row.data.studentCodeKey);
  if (studentCodeKey) return `student-code:${studentCodeKey}`;

  const studentCode = safeString(row.data.studentCode);
  if (studentCode) return `student-code:${row.data.spaceId ?? ""}:${studentCode}`;

  const uid = memberUid(row);
  return uid ? `uid:${uid}` : `doc:${row.id}`;
}

function preferMemberRow(current: MemberRow, candidate: MemberRow): MemberRow {
  if (Boolean(current.data.schoolPupilRegistration) !== Boolean(candidate.data.schoolPupilRegistration)) {
    return candidate.data.schoolPupilRegistration ? candidate : current;
  }
  const currentHasUid = !!memberUid(current);
  const candidateHasUid = !!memberUid(candidate);
  if (!currentHasUid && candidateHasUid) return candidate;
  if (currentHasUid && !candidateHasUid) return current;

  const currentHasCode = !!safeString(current.data.studentCode);
  const candidateHasCode = !!safeString(candidate.data.studentCode);
  if (!currentHasCode && candidateHasCode) return candidate;
  if (currentHasCode && !candidateHasCode) return current;

  return memberCreatedMillis(candidate) >= memberCreatedMillis(current) ? candidate : current;
}

function mergeMemberRows(rows: MemberRow[]): MemberRow[] {
  const groups = new Map<string, MemberRow[]>();
  for (const row of rows) {
    const key = memberGroupKey(row);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  return Array.from(groups.values()).map((group) => {
    const primary = group.reduce(preferMemberRow);
    const account = group.find(row => isActiveSpaceMember(row.data) && isAccountSpacePupil(row.data));
    const earliestCreated = group
      .map((row) => asDate(row.data.createdAt))
      .filter((date): date is Date => !!date)
      .sort((a, b) => a.getTime() - b.getTime())[0];

    return {
      ...primary,
      accountMemberId: account?.id,
      deviceCount: new Set(group.map(row => row.data.uid).filter(Boolean)).size,
      data: {
        ...primary.data,
        createdAt: earliestCreated ?? primary.data.createdAt,
      },
    };
  });
}

function readIsAdmin(profile: unknown): boolean {
  if (!isRecord(profile)) return false;
  if (profile.role === "admin") return true;
  const roles = profile.roles;
  return isRecord(roles) && roles.admin === true;
}

/**
 * Locale-safe link helper:
 * - keeps absolute URLs unchanged
 * - prefixes "/{locale}" for internal paths that start with "/"
 * - avoids double-prefix if already "/en/..." or "/no/..." or "/pt/..."
 */
function withLocale(locale: string, href: string): string {
  if (/^https?:\/\//i.test(href)) return href;
  if (!href.startsWith("/")) return href;

  const seg = href.split("/")[1];
  if (seg === "en" || seg === "no" || seg === "pt") return href;

  if (href === "/") return `/${locale}`;
  return `/${locale}${href}`;
}

function VerifiedPupilEmail({ user, spaceId, memberId }: { user: User; spaceId: string; memberId: string }) {
  const t = useTranslations("teacherMembers.access");
  const [email, setEmail] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    async function loadEmail() {
      const token = await user.getIdToken();
      if (controller.signal.aborted) return;
      const path = "/api/teacher/spaces/" + encodeURIComponent(spaceId) + "/members/" + encodeURIComponent(memberId) + "/account-email";
      const response = await fetch(path, {
        headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal,
      });
      if (!response.ok) return;
      const result = await response.json() as { email?: unknown };
      if (!controller.signal.aborted && typeof result.email === "string" && result.email) setEmail(result.email);
    }
    void loadEmail().catch(() => {});
    return () => controller.abort();
  }, [user, spaceId, memberId]);

  if (!email) return null;
  return <dl className="m-0 min-w-0 rounded-lg bg-slate-50 p-3">
    <dt className="text-xs font-semibold text-slate-600">{t("verifiedEmail")}</dt>
    <dd className="mb-0 ml-0 mt-1 break-all text-sm text-slate-950">{email}</dd>
  </dl>;
}

export type MemberView = "members" | "add" | "admissions";

export default function SpaceMembersContent({
  spaceId, view, hash = "", onAddMembers,
}: {
  spaceId: string;
  view: MemberView;
  hash?: string;
  onAddMembers?: () => void;
}) {
  const t = useTranslations("teacherMembers");
  const locale = useLocale();
  const embedded = Boolean(onAddMembers);
  const pupilAccessChoiceGroup = useId();

  const { user, profile, loading } = useUserProfile();
  const { closed: roomClosed, archived: roomArchived } = useSpaceRoomState(spaceId, user?.uid);
  const isAdmin = useMemo(() => readIsAdmin(profile), [profile]);

  const [spaceTitle, setSpaceTitle] = useState<string>(() => t("fallbacks.spaceTitle"));
  const [spaceCode, setSpaceCode] = useState("");
  const [roomDetails, setRoomDetails] = useState<{
    spaceId: string; uid: string;
    room: { ownerId: string | null; schoolId: string | null; acceptsAccountInvites: boolean } | null;
  } | null>(null);
  const currentRoomDetails = roomDetails && roomDetails.spaceId === spaceId && roomDetails.uid === user?.uid
    ? roomDetails
    : null;
  const currentRoom = currentRoomDetails?.room ?? null;
  const schoolId = currentRoom?.schoolId || null;
  const schoolRoom = Boolean(schoolId);
  const schoolEntryHref = schoolId ? withLocale(locale, `/join?school=${encodeURIComponent(schoolId)}`) : "";
  const { school: schoolPolicy, loading: schoolPolicyLoading } = useTeacherSpaceSchoolLookup(user, schoolId);
  const roomListHref = currentRoom
    ? "/teacher/spaces?area=" + teacherSpaceArea(currentRoom.schoolId, activeTeacherSchoolId(profile))
    : "/teacher/spaces";
  const pupilCodesAllowed = !schoolRoom || schoolPolicy?.allowPupilCodeAccess === true;
  const canOpenSubstitutes = schoolRoom && profile?.schoolId === schoolId && canAccessSchoolAdmin(profile);
  const [pupilNames, setPupilNames] = useState({ fullName: "", displayName: "" });
  const [pupilCodeConfirmation, setPupilCodeConfirmation] = useState<PupilCodeConfirmation | null>(null);
  const canManageStaff = Boolean(user && currentRoom && (isAdmin || currentRoom.ownerId === user.uid));
  const canInviteAccount = Boolean(user && currentRoom?.ownerId === user.uid && currentRoom.acceptsAccountInvites
    && canReviewRoomAccountRequests(schoolId, profile));
  const privatePupilCodeOwner = privatePupilCodeVisible
    && Boolean(user && currentRoom?.ownerId === user.uid && currentRoom.acceptsAccountInvites && !schoolRoom);
  const canManagePrivateCode = privatePupilCodeOwner && (!roomClosed || roomArchived);
  const canAddMembers = canManageStaff && !roomClosed;
  const showRoomCodeRequests = !roomArchived && pupilCodesAllowed;
  const canReviewAdmissions = canManagePrivateCode
    || (!roomArchived && canManageStaff && (canInviteAccount || pupilCodesAllowed));
  const visiblePupilCode = !roomArchived && pupilCodesAllowed && canManageStaff && pupilCodeConfirmation?.view === view
    && pupilCodeConfirmation.spaceId === spaceId && pupilCodeConfirmation.uid === user?.uid
    && (view !== "add" || canAddMembers)
    && (pupilCodeConfirmation.kind === "school" || canManagePrivateCode) ? pupilCodeConfirmation : null;
  const pupilCodePanel = useRef<HTMLDivElement>(null);
  const pupilPrintFrame = useRef<HTMLIFrameElement | null>(null);
  const [roomMembers, setRoomMembers] = useState<{ spaceId: string; uid: string; rows: MemberRow[] } | null>(null);
  const rows = roomMembers && roomMembers.spaceId === spaceId && roomMembers.uid === user?.uid
    ? roomMembers.rows
    : emptyMemberRows;
  const activeCoTeacher = Boolean(user && rows.some(({ id, data }) => id === `${spaceId}_${user.uid}`
    && data.spaceId === spaceId && data.uid === user.uid && isActiveSpaceCoTeacher(data)));
  const activeSchoolTeacher = Boolean(schoolId && profile?.role === "teacher"
    && profile.schoolId === schoolId && profile.schoolStatus === "active"
    && (profile.schoolRole === "school_teacher" || profile.schoolRole === "school_admin"));
  const canRecoverSchoolCode = activeSchoolTeacher && activeCoTeacher;
  const canViewAccountEmail = Boolean(user && profile?.role === "teacher" && currentRoom
    && (!schoolRoom || activeSchoolTeacher) && (currentRoom.ownerId === user.uid || activeCoTeacher));
  const [codeRequests, setCodeRequests] = useState<{
    spaceId: string; uid: string; status: SpaceAccessRequestStatus; rows: SpaceAccessRequest[];
  } | null>(null);
  const roomCodeRequests = codeRequests && codeRequests.spaceId === spaceId && codeRequests.uid === user?.uid
    ? codeRequests : null;
  const [search, setSearch] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"" | "co_teacher" | "observer">("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentBusy, setStudentBusy] = useState(false);
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [nameBusyId, setNameBusyId] = useState<string | null>(null);
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [additionFeedback, setAdditionFeedback] = useState<{ uid: string; spaceId: string; message: string; error?: true } | null>(null);
  const visibleAdditionFeedback = additionFeedback?.uid === user?.uid && additionFeedback?.spaceId === spaceId ? additionFeedback : null;
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [studentCodeBusyId, setStudentCodeBusyId] = useState<string | null>(null);

  const fmt = useMemo(() => {
    return (d: Date | null) => {
      if (!d) return t("common.dash");
      try {
        return new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(d);
      } catch {
        return d.toISOString();
      }
    };
  }, [locale, t]);

  // Keep fallback title in sync if locale changes (only if we still show fallback)
  useEffect(() => {
    setSpaceTitle((prev) => (prev === "" || prev === t("fallbacks.spaceTitle") ? t("fallbacks.spaceTitle") : prev));
  }, [t]);

  function buildStudentJoinLink(studentCode: string): string | null {
    if (!spaceCode || !studentCode || studentCode === t("common.dash")) return null;
    if (typeof window === "undefined") return null;

    const params = new URLSearchParams({
      code: spaceCode,
      studentCode,
    });

    return `${window.location.origin}${withLocale(locale, `/join?${params.toString()}`)}`;
  }

  useEffect(() => {
    const uid = user?.uid;
    if (!spaceId || !uid) return;

    let alive = true;
    getDoc(doc(db, "spaces", spaceId))
      .then((snap) => {
        if (!alive) return;
        const data = snap.data();
        const title = data && isRecord(data) ? safeString(data["title"]) : null;
        if (title) setSpaceTitle(title);
        setSpaceCode(getSpaceJoinCode(data));
        setRoomDetails({
          spaceId, uid,
          room: data ? {
            ownerId: getSpaceOwnerUid(data), schoolId: safeString(data.schoolId),
            acceptsAccountInvites: supportsRoomAccountRequests(data),
          } : null,
        });
      })
      .catch(() => {
        if (alive) setRoomDetails({ spaceId, uid, room: null });
      });
    return () => { alive = false; };
  }, [spaceId, user?.uid]);

  const legacyAnchor = (view === "members" && hash === "#manage-students")
    || (view === "add" && hash === "#add-students" && canAddMembers) ? hash : "";

  useEffect(() => {
    if (loading || !legacyAnchor) return;
    const section = document.getElementById(legacyAnchor.slice(1));
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  }, [legacyAnchor, loading]);

  useEffect(() => {
    const uid = user?.uid;
    if (!spaceId || !uid) return;

    const qy = query(
      collection(db, "spaceMembers"),
      where("spaceId", "==", spaceId),
      where("archived", "==", false),
      orderBy("createdAt", "desc")
    );
    let confirmed = false;

    return onSnapshot(qy, { includeMetadataChanges: true }, (snap) => {
      const next: MemberRow[] = snap.docs
        .map((d) => {
          const raw = d.data();
          const data: MemberData = isRecord(raw) ? (raw as MemberData) : {};
          return { id: d.id, data };
        });
      if (!snap.metadata.fromCache) confirmed = true;
      setCodeRequests({
        spaceId, uid,
        status: confirmed ? "ready" : "loading",
        rows: next.filter(row => row.data.status === "pending_approval").map(row => ({
          id: row.id, isAnon: row.data.isAnon === true,
          expiresAt: asDate(row.data.approvalExpiresAt)?.getTime(),
          name: next.find(other => other.data.participantId === row.data.participantId && other.data.displayName)?.data.displayName ?? "",
        })),
      });
      setRoomMembers({
        spaceId, uid,
        rows: next.filter((row) => row.data.active !== false && !["removed", "pending_approval"].includes(String(row.data.status ?? "").toLowerCase())),
      });
    }, () => {
      setRoomMembers({ spaceId, uid, rows: [] });
      setCodeRequests({ spaceId, uid, status: "failed", rows: [] });
    });
  }, [spaceId, user?.uid]);

  const displayRows = useMemo(() => mergeMemberRows(rows), [rows]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return displayRows;

    return displayRows.filter((r) => {
      const name = String(r.data.displayName ?? "").toLowerCase();
      const role = String(r.data.role ?? "").toLowerCase();
      const uid = String(r.data.userId ?? r.data.uid ?? "").toLowerCase();
      const participantId = String(r.data.participantId ?? "").toLowerCase();
      const studentCode = String(r.data.studentCode ?? "").toLowerCase();
      return name.includes(s) || role.includes(s) || uid.includes(s) || participantId.includes(s) || studentCode.includes(s);
    });
  }, [displayRows, search]);

  async function copyStudentCode(studentCode: string) {
    if (!studentCode || studentCode === t("common.dash")) return;

    try {
      await navigator.clipboard.writeText(studentCode);
      setInviteMessage(t("studentCode.messages.copied", { code: studentCode }));
      setInviteError(null);
    } catch {
      setInviteError(t("studentCode.messages.copyFailed"));
    }
  }

  async function copyStudentLink(studentCode: string) {
    const link = buildStudentJoinLink(studentCode);
    if (!link) {
      setInviteError(t("studentCode.messages.linkUnavailable"));
      return;
    }

    try {
      await navigator.clipboard.writeText(link);
      setInviteMessage(t("studentCode.messages.linkCopied"));
      setInviteError(null);
    } catch {
      setInviteError(t("studentCode.messages.copyFailed"));
    }
  }

  async function updateStudentCode(memberId: string, mode: "ensure" | "regenerate") {
    if (!spaceId || !user || !canManageStaff) return;

    setStudentCodeBusyId(memberId);
    setInviteMessage(null);
    setInviteError(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch(
        `/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/${encodeURIComponent(memberId)}/student-code`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ mode }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        studentCode?: string;
      };

      if (!response.ok || !data.ok) {
        throw new Error(data.error || t("studentCode.messages.updateFailed"));
      }

      setInviteMessage(t("studentCode.messages.updated", { code: data.studentCode || "" }));
    } catch (error: unknown) {
      setInviteError(error instanceof Error ? error.message : String(error));
    } finally {
      setStudentCodeBusyId(null);
    }
  }

  async function inviteStaff() {
    const email = inviteEmail.trim().toLowerCase();
    if (!spaceId || !user || !email || !inviteRole || !canManageStaff) return;

    setInviteBusy(true);
    setAdditionFeedback(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/staff`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email, role: inviteRole }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        member?: { displayName?: string; email?: string; role?: string };
      };

      if (!response.ok || !data.ok) {
        throw new Error(response.status === 404 ? t("staff.verifiedAccountMissing") : data.error || t("staff.failed"));
      }

      setInviteEmail("");
      setInviteRole("");
      setAdditionFeedback({ uid: user.uid, spaceId, message: t("staff.added", { name: data.member?.displayName || data.member?.email || email }) });
    } catch (error: unknown) {
      setAdditionFeedback({ uid: user.uid, spaceId, message: error instanceof Error ? error.message : String(error), error: true });
    } finally {
      setInviteBusy(false);
    }
  }

  useEffect(() => {
    if (visiblePupilCode) pupilCodePanel.current?.focus();
    return () => pupilPrintFrame.current?.remove();
  }, [visiblePupilCode]);

  function showIssuedCode(code: string, commonCodeReady?: boolean, origin: "members" | "add" = "members", displayName?: string) {
    if (spaceId && user) {
      setPupilCodeConfirmation({ kind: "school", spaceId, uid: user.uid, code, commonCodeReady, view: origin, displayName });
    }
  }

  function setIssuedCodeFeedback(message: string, error?: true) {
    if (view === "add" && spaceId && user) {
      setAdditionFeedback({ uid: user.uid, spaceId, message, error });
    } else if (error) {
      setInviteError(message);
    } else {
      setInviteError(null);
      setInviteMessage(message);
    }
  }

  async function copyIssuedCode(code: string, entryLink = false) {
    if (!user || auth.currentUser !== user) return;
    try {
      await navigator.clipboard.writeText(code);
      setIssuedCodeFeedback(t(entryLink ? "schoolPupil.entryCopied" : "schoolPupil.copied"));
    } catch {
      setIssuedCodeFeedback(t(entryLink ? "schoolPupil.errors.pupil_link_copy_failed" : "studentCode.messages.copyFailed"), true);
    }
  }

  function printNewSchoolPupilCard() {
    if (!user || auth.currentUser !== user || visiblePupilCode?.kind !== "school" || !visiblePupilCode.displayName || !schoolEntryHref) return;
    pupilPrintFrame.current?.remove();
    try {
      pupilPrintFrame.current = printPupilCodeCard(locale, t("schoolPupil.print.title"), visiblePupilCode.displayName, [
        { label: t("schoolPupil.issued"), value: visiblePupilCode.code, code: true },
        { label: t("schoolPupil.print.address"), value: visiblePupilCode.commonCodeReady
          ? t("studentCode.printCommonInstructions") : new URL(schoolEntryHref, window.location.origin).href },
      ]);
    } catch {
      setIssuedCodeFeedback(t("schoolPupil.errors.pupil_code_print_failed"), true);
    }
  }

  async function createStudent() {
    const displayName = studentName.replace(/\s+/g, " ").trim();
    if (!spaceId || !user || !canManageStaff || !(schoolRoom ? pupilNames.fullName.trim() : displayName)) return;

    setStudentBusy(true);
    setAdditionFeedback(null);
    setPupilCodeConfirmation(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/create-student`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(schoolRoom ? pupilNames : { displayName }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        member?: { id?: string; displayName?: string; studentCode?: string; commonCodeReady?: boolean };
      };

      if (!response.ok || !data.ok) {
        const key = "schoolPupil.errors." + data.error;
        throw new Error(schoolRoom && t.has(key) ? t(key) : data.error || t("createStudent.messages.failed"));
      }
      const member = data.member;
      if (schoolRoom && member?.studentCode) {
        setPupilNames({ fullName: "", displayName: "" });
        showIssuedCode(member.studentCode, member.commonCodeReady, "add", member.displayName);
        return;
      }

      setStudentName("");
      if (canManagePrivateCode && member?.id) {
        setPupilCodeConfirmation({
          kind: "private", spaceId, uid: user.uid, view: "add", memberId: member.id, displayName: member.displayName || displayName,
        });
        return;
      }
      setAdditionFeedback({
        uid: user.uid,
        spaceId,
        message: t("createStudent.messages.created", {
          name: member?.displayName || displayName,
          code: member?.studentCode || "",
        }),
      });
    } catch (error: unknown) {
      setAdditionFeedback({ uid: user.uid, spaceId, message: error instanceof Error ? error.message : String(error), error: true });
    } finally {
      setStudentBusy(false);
    }
  }

  function startEditingName(memberId: string, currentName: string) {
    setEditingNameId(memberId);
    setNameDraft(currentName === t("common.dash") ? "" : currentName);
    setInviteMessage(null);
    setInviteError(null);
  }

  function cancelEditingName() {
    setEditingNameId(null);
    setNameDraft("");
  }

  async function saveStudentName(memberId: string) {
    const displayName = nameDraft.replace(/\s+/g, " ").trim();
    if (!spaceId || !user || !canManageStaff || !displayName) return;

    setNameBusyId(memberId);
    setInviteMessage(null);
    setInviteError(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch(
        `/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/${encodeURIComponent(memberId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ displayName }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Kunne ikke lagre navnet.");
      }

      setInviteMessage(`Navnet ble oppdatert til ${displayName}.`);
      cancelEditingName();
    } catch (error: unknown) {
      setInviteError(error instanceof Error ? error.message : String(error));
    } finally {
      setNameBusyId(null);
    }
  }

  async function removeStudent(memberId: string, displayName: string) {
    if (!spaceId || !user || !canManageStaff) return;

    const confirmed = window.confirm(t("removeStudent.confirm", { name: displayName }));
    if (!confirmed) return;

    setRemovingMemberId(memberId);
    setInviteMessage(null);
    setInviteError(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch(
        `/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/${encodeURIComponent(memberId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action: "remove" }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        throw new Error(data.error || t("removeStudent.messages.failed"));
      }

      setInviteMessage(t("removeStudent.messages.removed", { name: displayName }));
      setExpandedMemberId((current) => (current === memberId ? null : current));
    } catch (error: unknown) {
      setInviteError(error instanceof Error ? error.message : String(error));
    } finally {
      setRemovingMemberId(null);
    }
  }

  async function removeStaff(targetUid: string) {
    if (!spaceId || !user || !targetUid || !canManageStaff) return;

    setRemovingUid(targetUid);
    setInviteMessage(null);
    setInviteError(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch(
        `/api/teacher/spaces/${encodeURIComponent(spaceId)}/staff?uid=${encodeURIComponent(targetUid)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not remove access.");
      }

      setInviteMessage("Tilgangen ble fjernet.");
    } catch (error: unknown) {
      setInviteError(error instanceof Error ? error.message : String(error));
    } finally {
      setRemovingUid(null);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-4xl p-4 text-sm text-muted-foreground">{t("common.loading")}</div>;
  }

  if (!spaceId) {
    return <div className="mx-auto max-w-4xl p-4 text-sm text-red-600">{t("errors.missingSpaceId")}</div>;
  }

  const membersHref = withLocale(locale, `/teacher/spaces/${spaceId}/members`);
  const addMembersHref = membersHref + "?tab=add";
  const navigation: { view: MemberView; href: string; label: string }[] = [
    { view: "members", href: membersHref, label: t("sections.manageTitle") },
  ];
  if (canAddMembers) {
    navigation.push({ view: "add", href: addMembersHref, label: t("sections.addTitle") });
  }
  if (canReviewAdmissions) {
    navigation.push({ view: "admissions", href: membersHref + "?tab=admissions", label: t("approval.title") });
  }
  const pupilCodeElement = visiblePupilCode?.kind === "school" ? (
    <div ref={pupilCodePanel} tabIndex={-1} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-3">
      <div role="status">
        {visiblePupilCode.displayName ? (
          <p className="mb-2 mt-0 text-sm font-semibold">{t("createStudent.messages.addedToRoom", { name: visiblePupilCode.displayName })}</p>
        ) : null}
        <p className="m-0 text-sm font-semibold">{t("schoolPupil.issued")}</p>
        <p className="my-1 font-mono text-lg font-semibold tracking-wide">{visiblePupilCode.code}</p>
        <p className="m-0 text-sm text-slate-600">{t(visiblePupilCode.commonCodeReady ? "schoolPupil.commonIssuedHint" : "schoolPupil.issuedHint")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondaryButton} onClick={() => void copyIssuedCode(visiblePupilCode.code)}>{t("studentCode.actions.copy")}</button>
        {schoolEntryHref ? (
          <button type="button" className={secondaryButton} onClick={() => void copyIssuedCode(new URL(schoolEntryHref, window.location.origin).href, true)}>
            {t("schoolPupil.copyEntry")}
          </button>
        ) : null}
        {schoolEntryHref && visiblePupilCode.displayName ? (
          <button type="button" className={secondaryButton} onClick={printNewSchoolPupilCard}>{t("schoolPupil.print.action")}</button>
        ) : null}
        <button type="button" className={secondaryButton} onClick={() => setPupilCodeConfirmation(null)}>{t("schoolPupil.closeCode")}</button>
      </div>
    </div>
  ) : visiblePupilCode?.kind === "private" && user ? (
    <div ref={pupilCodePanel} tabIndex={-1} className="mt-3 space-y-2">
      <p role="status" className="m-0 text-sm font-semibold text-emerald-900">
        {t("createStudent.messages.addedToRoom", { name: visiblePupilCode.displayName })}
      </p>
      <PrivateTeacherPupilCode key={JSON.stringify([user.uid, spaceId, visiblePupilCode.memberId])}
        user={user} spaceId={spaceId} memberId={visiblePupilCode.memberId}
        displayName={visiblePupilCode.displayName} mode="new-pupil" />
    </div>
  ) : null;

  const printMenu = view === "members" && !roomArchived ? <details className="group relative">
      <summary className={`${secondaryButton} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Printer aria-hidden="true" className="h-4 w-4" />
        {t("actions.printOptions")}
        <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180" />
      </summary>
      <ul className="m-0 mt-2 list-none rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-sm sm:absolute sm:right-0 sm:z-10 sm:w-max sm:max-w-64">
        {pupilCodesAllowed ? <li>
          <Link
            href={withLocale(locale, `/teacher/spaces/${spaceId}/members/print`)}
            className="block rounded-lg px-3 py-2 font-medium text-slate-800 no-underline hover:bg-slate-50"
          >
            {t("actions.printStudentCodes")}
          </Link>
        </li> : null}
        <li>
          <Link
            href={withLocale(locale, `/teacher/spaces/${spaceId}/members/guardian-print`)}
            className="block rounded-lg px-3 py-2 font-medium text-slate-800 no-underline hover:bg-slate-50"
          >
            {t("actions.printGuardianInfo")}
          </Link>
        </li>
      </ul>
    </details> : null;

  return (
    <div className={embedded ? "min-w-0" : "mx-auto max-w-4xl px-4 py-5 sm:px-6"}>
      {!embedded ? <>
        <header className="mb-5">
          <nav aria-label={t("navigationLabel")} className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <Link
              href={withLocale(locale, `/teacher/spaces/${spaceId}`)}
              className="inline-flex items-center gap-2 font-medium text-slate-700 hover:text-slate-950"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              {t("actions.backToSpace")}
            </Link>
            <Link href={withLocale(locale, roomListHref)} className="font-medium text-slate-700 hover:text-slate-950">
              {t("actions.allSpaces")}
            </Link>
          </nav>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="m-0 text-2xl font-semibold text-slate-950 sm:text-3xl">{t("title")}</h1>
              <p className="mb-0 mt-1 break-words text-sm text-slate-600">{t("subtitle", { spaceTitle })}</p>
            </div>

            {printMenu}
          </div>
        </header>

        <nav aria-label={t("views.navigationLabel")} className="mb-4 flex flex-wrap gap-2">
          {navigation.map((item) => (
            <Link
              key={item.view}
              href={item.href}
              aria-current={view === item.view ? "page" : undefined}
              className={view === item.view ? primaryButton : secondaryButton}
            >
              {item.label}
              {item.view === "admissions" && view !== "admissions" && user ? (
                <SpacePendingAdmissionBadge
                  spaceId={spaceId}
                  user={user}
                  showAccountRequests={canInviteAccount}
                  showCodeRequests={pupilCodesAllowed}
                  roomClosed={roomClosed}
                  codeRequests={roomCodeRequests?.status === "ready" ? roomCodeRequests.rows : []}
                />
              ) : null}
            </Link>
          ))}
        </nav>

        {roomClosed ? <SpaceRoomClosedNotice teaching archived={roomArchived} /> : null}
      </> : null}

      {view === "admissions" && canReviewAdmissions && user ? (
        <SpaceAccessRequests key={`${user.uid}:${spaceId}`} spaceId={spaceId} user={user}
          requests={showRoomCodeRequests ? roomCodeRequests?.rows ?? [] : []}
          codeRequestStatus={showRoomCodeRequests ? roomCodeRequests?.status ?? "loading" : schoolPolicyLoading ? "loading" : "ready"}
          showAccountRequests={!roomArchived && canInviteAccount} roomClosed={roomClosed}
          showPrivateCodeRequests={canManagePrivateCode} />
      ) : null}

      {view === "admissions" && !canReviewAdmissions ? (
        <section id="access-requests" aria-labelledby="access-requests-title" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 id="access-requests-title" className="m-0 text-lg font-semibold text-slate-950">{t("approval.title")}</h2>
          <p role="status" className="mb-0 mt-1 text-sm text-slate-600">
            {t(!currentRoomDetails || schoolPolicyLoading ? "common.loading" : "views.admissionsUnavailable")}
          </p>
        </section>
      ) : null}

      {view === "members" ? <section id="manage-students" tabIndex={-1} aria-labelledby="manage-students-heading" className="mt-4 scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="manage-students-heading" className="m-0 text-lg font-semibold text-slate-950">{t("sections.manageTitle")}</h2>
            <p className="mb-0 mt-1 text-sm text-slate-600">{t("memberCount", { count: filtered.length })}</p>
          </div>
          <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:flex-row sm:items-center">
            <input
              type="search"
              aria-label={t("search.label")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("search.placeholder")}
              className={`${fieldClass} sm:w-56`}
            />
            {canAddMembers && onAddMembers ? (
              <button type="button" onClick={onAddMembers} className={secondaryButton}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                {t("sections.addTitle")}
              </button>
            ) : canAddMembers ? (
              <Link href={addMembersHref} className={secondaryButton}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                {t("sections.addTitle")}
              </Link>
            ) : null}
            {embedded ? printMenu : null}
          </div>
        </div>
        <p role="status" className={inviteMessage ? "mb-0 mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" : "sr-only"}>{inviteMessage}</p>
        {pupilCodeElement}
        {inviteError ? <p role="alert" className="mb-0 mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{inviteError}</p> : null}

        <div className="mt-4 grid gap-3">
          {filtered.length === 0 ? (
            <p className="m-0 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-600">
              {t("empty")}
            </p>
          ) : (
            filtered.map((r) => {
              const name = String(r.data.displayName ?? t("common.dash"));
              const staffRole = String(r.data.staffRole ?? "");
              const role = staffRole || String(r.data.role ?? "member");
              const roleLabel = t.has(`roles.${role}`) ? t(`roles.${role}`) : role;
              const joined = fmt(asDate(r.data.createdAt));
              const accountLinked = r.data.schoolPupilRegistration === true && Boolean(safeString(r.data.schoolPupilAccountUid));
              const isAnon = !r.accountMemberId && Boolean(r.data.isAnon);
              const uid = String(r.data.userId ?? r.data.uid ?? t("common.dash"));
              const studentCode = safeString(r.data.studentCode);
              const isStudent = role === "student";
              const schoolPupil = Boolean(r.data.schoolPupilId);
              const hasPupilAccount = Boolean(r.accountMemberId);
              const usesPupilCode = !hasPupilAccount && (isAnon || schoolPupil);
              const canEditLegacyCode = canManageStaff && !hasPupilAccount && (Boolean(studentCode) || !privatePupilCodeOwner);
              const substituteExpiry = role === "substitute" ? asDate(r.data.substituteExpiresAt) : null;
              const accessLabel = substituteExpiry ? t("access.substituteUntil", { date: fmt(substituteExpiry) })
                : !isActiveSpaceMember(r.data) ? t("access.inactive")
                  : isStudent ? usesPupilCode
                    ? t(pupilCodesAllowed ? "approval.schoolPupil" : "access.codeDisabled")
                    : t("approval.studentAccount")
                    : schoolRoom && ["teacher", "co_teacher", "observer"].includes(role) && uid !== currentRoom?.ownerId
                      ? t("access.schoolStaff") : null;
              const deviceCount = r.deviceCount ?? 1;
              const isOpen = expandedMemberId === r.id;
              const isEditingName = editingNameId === r.id;
              const headingId = `member-name-${r.id}`;
              const detailsId = `member-details-${r.id}`;
              const canRemoveStaff = Boolean(
                canManageStaff &&
                uid &&
                  uid !== t("common.dash") &&
                  uid !== currentRoom?.ownerId &&
                  ["teacher", "co_teacher", "observer"].includes(role)
              );

              return (
                <article key={r.id} className={`rounded-xl border border-solid bg-white shadow-sm ${isOpen ? "border-sky-300" : "border-slate-300"}`}>
                  <div className={`relative flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${isOpen ? "rounded-t-xl bg-sky-50" : "rounded-xl hover:bg-slate-50"}`}>
                    <div className="min-w-0 flex-1 basis-32">
                      {!roomArchived && isEditingName ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            aria-label={t("createStudent.placeholder")}
                            value={nameDraft}
                            onChange={(event) => setNameDraft(event.target.value)}
                            className={`${fieldClass} flex-1 basis-40`}
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => void saveStudentName(r.id)}
                            disabled={nameBusyId === r.id || !nameDraft.trim()}
                            className={primaryButton}
                          >
                            {t(nameBusyId === r.id ? "actions.savingName" : "actions.saveName")}
                          </button>
                          <button type="button" onClick={cancelEditingName} disabled={nameBusyId === r.id} className={secondaryButton}>
                            {t("actions.cancelEdit")}
                          </button>
                        </div>
                      ) : (
                        <div>
                          <h3 id={headingId} className="m-0 break-words text-base font-semibold text-slate-950">{name}</h3>
                          <p className="mb-0 mt-1 text-sm text-slate-600">
                            {roleLabel}{accessLabel ? ` · ${accessLabel}` : null}
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedMemberId(isOpen ? null : r.id)}
                      className={`${secondaryButton} shrink-0 ${isEditingName ? "" : "after:absolute after:inset-0 after:content-['']"}`}
                      aria-describedby={isEditingName ? undefined : headingId}
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? detailsId : undefined}
                    >
                      {t(isOpen ? "actions.hideDetails" : "actions.showDetails")}
                      <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                  </div>

                  {isOpen ? (
                    <div id={detailsId} className="grid gap-4 border-0 border-t border-solid border-sky-200 px-4 py-4">
                      {user && canViewAccountEmail && r.accountMemberId ? (
                        <VerifiedPupilEmail key={JSON.stringify([user.uid, spaceId, r.accountMemberId, r.data.schoolPupilAccountUid])}
                          user={user} spaceId={spaceId} memberId={r.accountMemberId} />
                      ) : null}
                      {canManagePrivateCode && user && isStudent && usesPupilCode && isActiveSpaceMember(r.data) ? (
                        <PrivateTeacherPupilCode key={`${user.uid}:${spaceId}:${r.id}:${roomArchived}`}
                          user={user} spaceId={spaceId} memberId={r.id} displayName={name} mode={roomArchived ? "browsers" : "member"} />
                      ) : null}

                      {!roomArchived && isStudent && schoolRoom && user && (!hasPupilAccount || schoolPupil)
                        && (pupilCodesAllowed || schoolPupil) && (canManageStaff || (pupilCodesAllowed && canRecoverSchoolCode && schoolPupil
                        && r.data.schoolPupilRegistration === true && isActiveSpaceMember(r.data))) ? (
                        <SchoolSpacePupilCard
                          key={JSON.stringify([user.uid, r.id, r.data.schoolPupilId, canManageStaff])}
                          spaceId={spaceId} schoolEntryHref={schoolEntryHref} roomCode={spaceCode}
                          memberId={r.id} registered={schoolPupil} viewerUid={user.uid}
                          onCodeIssued={showIssuedCode} onCodeShown={() => setPupilCodeConfirmation(null)}
                          recoveryOnly={!canManageStaff}
                          pupilCodesAllowed={pupilCodesAllowed && !hasPupilAccount}
                          accountLinkUser={!hasPupilAccount && !roomClosed && canInviteAccount && r.data.schoolPupilRegistration === true && isActiveSpaceMember(r.data) ? user : undefined}
                          accountLinked={accountLinked}
                        />
                      ) : null}

                      {!roomArchived && pupilCodesAllowed && isStudent && !schoolPupil && (studentCode || canEditLegacyCode) ? (
                        <details className="group rounded-lg border border-slate-200 bg-slate-50">
                          <summary className={disclosureClass}>
                            {t("studentCode.legacyAccess")}
                            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-180" />
                          </summary>
                          <div className="space-y-3 border-t border-slate-200 p-3">
                            {studentCode ? (
                              <dl className="m-0">
                                <dt className="text-xs font-semibold text-slate-600">{t("privatePupilCode.roomCode")}</dt>
                                <dd className="mb-0 ml-0 mt-1 font-mono text-base font-semibold text-slate-950">{studentCode}</dd>
                              </dl>
                            ) : null}
                            {canManageStaff ? (
                              <div className="flex flex-wrap gap-2">
                                {studentCode ? <>
                                  <button type="button" onClick={() => void copyStudentLink(studentCode)} className={secondaryButton}>
                                    {t("studentCode.actions.copyLink")}
                                  </button>
                                  <button type="button" onClick={() => void copyStudentCode(studentCode)} className={secondaryButton}>
                                    {t("studentCode.actions.copy")}
                                  </button>
                                </> : null}
                                {canEditLegacyCode ? (
                                  <button type="button"
                                    onClick={() => void updateStudentCode(r.id, studentCode ? "regenerate" : "ensure")}
                                    disabled={studentCodeBusyId === r.id || removingMemberId === r.id}
                                    className={secondaryButton}>
                                    {t(studentCodeBusyId === r.id ? "studentCode.actions.working"
                                      : studentCode ? "studentCode.actions.regenerate" : "studentCode.actions.create")}
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </details>
                      ) : null}

                      {isStudent && canManageStaff ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            {!roomArchived && !schoolPupil && editingNameId !== r.id ? (
                              <button type="button" onClick={() => startEditingName(r.id, name)} className={secondaryButton}>
                                {t("actions.editName")}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => void removeStudent(r.id, name)}
                              disabled={removingMemberId === r.id}
                              className={`${dangerButton} sm:ml-auto`}
                            >
                              {removingMemberId === r.id ? t("removeStudent.actions.removing") : t("removeStudent.actions.remove")}
                            </button>
                          </div>
                          {!roomArchived && pupilCodesAllowed && !schoolPupil && !hasPupilAccount ? <TeacherPupilPicker spaceId={spaceId} schoolRoom={schoolRoom} targetMemberId={r.id} targetName={name} /> : null}
                        </>
                      ) : null}

                      {canRemoveStaff ? (
                        <div>
                          <button type="button" onClick={() => removeStaff(uid)} disabled={removingUid === uid} className={dangerButton}>
                            {t(removingUid === uid ? "actions.removingStaff" : "actions.removeStaff")}
                          </button>
                        </div>
                      ) : null}

                      <details className="group rounded-lg border border-slate-200">
                        <summary className={disclosureClass}>
                          {t("sections.memberDetails")}
                          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-180" />
                        </summary>
                        <dl className="m-0 grid gap-3 border-t border-slate-200 p-3 text-sm sm:grid-cols-[auto_auto_minmax(0,1fr)]">
                          <div>
                            <dt className="text-xs font-semibold text-slate-600">{t("table.type")}</dt>
                            <dd className="mb-0 ml-0 mt-1 text-slate-950">{t(isAnon ? "types.anon" : "types.signedIn")}</dd>
                          </div>
                          <div>
                            <dt className="text-xs font-semibold text-slate-600">{t("table.joined")}</dt>
                            <dd className="mb-0 ml-0 mt-1 text-slate-950">{joined}</dd>
                          </div>
                          <div>
                            <dt className="text-xs font-semibold text-slate-600">{t("table.uid")}</dt>
                            <dd className="mb-0 ml-0 mt-1 break-all font-mono text-xs text-slate-950">{uid}</dd>
                          </div>
                          {deviceCount > 1 ? (
                            <div className="sm:col-span-3">
                              <dt className="font-semibold text-slate-800">{t("devices.count", { count: deviceCount })}</dt>
                              <dd className="mb-0 ml-0 mt-1 text-xs text-slate-600">{t("devices.description")}</dd>
                            </div>
                          ) : null}
                        </dl>
                      </details>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      </section> : null}

      {view === "add" && !canAddMembers ? (
        <section id="add-students" aria-labelledby="add-students-heading" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 id="add-students-heading" className="m-0 text-lg font-semibold text-slate-950">{t("sections.addTitle")}</h2>
          <p role="status" className="mb-0 mt-1 text-sm text-slate-600">
            {t(currentRoomDetails ? "views.addUnavailable" : "common.loading")}
          </p>
        </section>
      ) : null}

      {view === "add" && canAddMembers ? (
        <section id="add-students" tabIndex={-1} aria-labelledby="add-students-heading" className="mt-4 scroll-mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 id="add-students-heading" className="m-0 text-lg font-semibold text-slate-950">{t("sections.addTitle")}</h2>
          {pupilCodeElement}
          {user && canInviteAccount ? (
            <SchoolRoomAccountInvitations key={"account-invite:" + user.uid + ":" + spaceId}
              spaceId={spaceId} user={user} roomCode={spaceCode}
              choiceName={pupilAccessChoiceGroup} schoolAccountRequired={schoolPolicy?.allowPupilCodeAccess === false}>
              {schoolRoom ? (
                <div id="member-more-options">
                  <TeacherPupilPicker key={"account-restore:" + user.uid + ":" + spaceId} spaceId={spaceId} schoolRoom accountRestoreOnly />
                </div>
              ) : null}
            </SchoolRoomAccountInvitations>
          ) : schoolPolicy?.allowPupilCodeAccess === false ? (
            <p className="m-0 text-sm text-slate-600">{t("sections.accountRequired")}</p>
          ) : null}
          {pupilCodesAllowed ? (
            <SpacePupilAccessChoice id="manage-pupil-codes" name={pupilAccessChoiceGroup} icon={KeyRound}
              title={t("sections.pupilCodes")} description={t("sections.pupilCodesSummary")}>
              <div className="grid gap-2">
                <TeacherPupilPicker key={(user?.uid ?? "") + ":" + spaceId} spaceId={spaceId} schoolRoom={schoolRoom} codeOnly={schoolRoom && canInviteAccount} />
                <details id="create-code-pupil" className="group rounded-xl border border-solid border-slate-200 bg-white">
                  <summary className={`${disclosureClass} min-h-14 gap-3`}>
                    <KeyRound aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block">{t("sections.createCodePupil")}</span>
                      <span className="block text-xs font-normal text-slate-600">{t("createStudent.summary")}</span>
                    </span>
                    <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-180" />
                  </summary>
                  <form className="grid gap-3 border-0 border-t border-solid border-slate-200 p-3"
                    onSubmit={(event) => { event.preventDefault(); if (!studentBusy) void createStudent(); }}>
                    <p id="new-student-hint" className="m-0 text-sm text-slate-600">{t("createStudent.checkExisting")}</p>
                    <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      {schoolRoom ? (
                        <SchoolPupilNameFields names={pupilNames} onChange={setPupilNames} disabled={studentBusy} />
                      ) : (
                        <input
                          aria-label={t("createStudent.placeholder")}
                          value={studentName}
                          onChange={(event) => setStudentName(event.target.value)}
                          placeholder={t("createStudent.placeholder")}
                          className={fieldClass}
                        />
                      )}
                      <button type="submit" aria-describedby="new-student-hint"
                        disabled={studentBusy || !(schoolRoom ? pupilNames.fullName.trim() : studentName.trim())}
                        className={primaryButton}>
                        {t(studentBusy ? "createStudent.actions.working" : "createStudent.actions.create")}
                      </button>
                    </div>
                  </form>
                </details>
              </div>
            </SpacePupilAccessChoice>
          ) : null}

          <div className="border-0 border-t border-solid border-slate-200 pt-3">
            <details id="invite-room-staff" className="group/staff rounded-xl border border-slate-200">
              <summary className={`${disclosureClass} gap-3`}>
                <UserRoundPlus aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-600" />
                <span className="min-w-0 flex-1">{t("sections.inviteStaff")}</span>
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open/staff:rotate-180" />
              </summary>
              <form className="grid gap-2 border-0 border-t border-solid border-slate-200 p-3"
                onSubmit={(event) => { event.preventDefault(); if (!inviteBusy) void inviteStaff(); }}>
                <div className="grid items-end gap-2 sm:grid-cols-[9.5rem_minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    <label htmlFor="new-member-role" className="mb-1 block text-sm font-medium">{t("table.role")}</label>
                    <div className="relative">
                      <select id="new-member-role" value={inviteRole} required
                        onChange={(event) => {
                          const value = event.target.value;
                          setInviteRole(value === "co_teacher" || value === "observer" ? value : "");
                        }}
                        className={`${fieldClass} appearance-none pr-8`}>
                        <option value="" disabled>{t("staff.chooseRole")}</option>
                        <option value="co_teacher">{t("roles.co_teacher")}</option>
                        <option value="observer">{t("roles.observer")}</option>
                      </select>
                      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="staff-invite-email" className="mb-1 block text-sm font-medium">{t("staff.email")}</label>
                    <input id="staff-invite-email" type="email" required aria-describedby="staff-account-hint"
                      value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} className={fieldClass} />
                  </div>
                  <button type="submit" disabled={inviteBusy || !inviteRole || !inviteEmail.trim()} className={primaryButton}>
                    {t(inviteBusy ? "staff.inviting" : "staff.invite")}
                  </button>
                </div>
                <p id="staff-account-hint" className="m-0 text-sm text-slate-600">{t("staff.accountHint")}</p>
              </form>
              {schoolRoom ? (
                <div className="border-0 border-t border-solid border-slate-200 px-3 py-3">
                  <h3 className="m-0 text-sm font-semibold text-slate-950">{t("staff.substitute")}</h3>
                  {canOpenSubstitutes ? (
                    <Link href={withLocale(locale, "/school/spaces#space-substitutes-heading")} className="mt-1 inline-block text-sm font-semibold text-emerald-800 underline underline-offset-4">
                      {t("staff.manageSubstitutes")}
                    </Link>
                  ) : <p className="mb-0 mt-1 text-sm text-slate-600">{t("staff.substituteViaSchool")}</p>}
                </div>
              ) : null}
            </details>
          </div>
          {visibleAdditionFeedback ? (
            <p role={visibleAdditionFeedback.error ? "alert" : "status"}
              className={`m-0 rounded-lg px-3 py-2 text-sm ${visibleAdditionFeedback.error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900"}`}>
              {visibleAdditionFeedback.message}
            </p>
          ) : null}
        </section>
      ) : null}

    </div>
  );
}
