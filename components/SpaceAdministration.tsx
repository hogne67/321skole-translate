"use client";

import { useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown, ClipboardList, Copy, Pencil, Plus, Settings2, UserPlus, Users } from "lucide-react";
import type { User } from "firebase/auth";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useLocale, useTranslations } from "next-intl";
import SpaceJoinLinks from "./SpaceJoinLinks";
import type { MemberView } from "./SpaceMembersContent";
import SpacePendingAdmissionBadge from "./SpacePendingAdmissionBadge";
import SpaceRoomClosureAction from "./SpaceRoomClosureAction";
import SpaceRoomClosedNotice from "./SpaceRoomClosedNotice";
import { db } from "@/lib/firebase";
import { getSpaceJoinCode } from "@/lib/spaceCode";
import { privatePupilCodeVisible } from "@/lib/privatePupilCodeConfig";
import { isLessonAiFeedbackDisabled } from "@/lib/security/lessonAiFeedbackPolicy";
import { isWritingAiDisabled } from "@/lib/security/writingAiPolicy";
import type { SpaceDoc } from "@/lib/spacesClient";
import { canChangeSpaceRoomArchive, canChangeSpaceRoomClosure, isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { supportsRoomAccountRequests, type TeacherSpaceArea } from "@/lib/teacherSpaceArea";

const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-solid border-slate-300 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-800 no-underline hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
type Notice = { area: "code" | "name" | "ai"; text: string; error?: boolean };
type RoomPanel = MemberView | "invite" | "status";

const SpaceMembersContent = dynamic(() => import("./SpaceMembersContent"), {
  loading: MemberPanelLoading,
});

function MemberPanelLoading() {
  const t = useTranslations("teacherMembers.common");
  return <p role="status" className="mt-4 text-sm text-slate-600">{t("loading")}</p>;
}

function RoomAiSetting({ label, settingDisabled, busy, onChange }: {
  label: string;
  settingDisabled: boolean;
  busy: boolean;
  onChange: (disabled: boolean) => void;
}) {
  const detail = useTranslations("spaceDetail.administration");
  const name = useId();
  const options = [
    { label: detail("aiOn"), value: false, selectedClass: "border-emerald-800 bg-emerald-800 text-white" },
    { label: detail("aiOff"), value: true, selectedClass: "border-slate-800 bg-slate-800 text-white" },
  ];

  return (
    <fieldset aria-disabled={busy} className="m-0 flex min-w-0 flex-col justify-end rounded-lg border border-solid border-slate-200 bg-white px-3 pb-3 pt-1.5">
      <legend className="px-1 text-sm font-semibold text-slate-900">{label}</legend>
      <div className="grid w-full max-w-52 grid-cols-2 gap-2">
        {options.map(({ label: optionLabel, value, selectedClass }) => {
          const selected = settingDisabled === value;
          return (
            <label key={optionLabel} className={busy ? "cursor-wait" : "cursor-pointer"}>
              <input
                className="peer sr-only"
                type="radio"
                name={name}
                checked={selected}
                onClick={(event) => { if (busy) event.preventDefault(); }}
                onChange={() => onChange(value)}
              />
              <span className={
                "flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-solid px-2 py-1 text-sm font-semibold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700 "
                + (selected ? selectedClass : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100")
              }>
                <Check aria-hidden="true" className={selected ? "h-4 w-4" : "invisible h-4 w-4"} />
                {optionLabel}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function SpaceAdministration({
  spaceId, space, area, user, canControl, canManageMembers, canSetLessonAiFeedbackPolicy, isOwner,
  showAccountRequests, showCodeRequests,
}: {
  spaceId: string;
  space: SpaceDoc;
  area: TeacherSpaceArea;
  user: User | null;
  canControl: boolean;
  canManageMembers: boolean;
  isOwner: boolean;
  canSetLessonAiFeedbackPolicy: boolean;
  showAccountRequests: boolean;
  showCodeRequests: boolean;
}) {
  const t = useTranslations("spaces");
  const detail = useTranslations("spaceDetail.administration");
  const locale = useLocale();
  const editNameButton = useRef<HTMLButtonElement>(null);
  const addMemberButton = useRef<HTMLButtonElement>(null);
  const membersPanelId = useId();
  const invitePanelId = useId();
  const roomStatusPanelId = useId();
  const [selection, setSelection] = useState<{ closed: boolean; panel: RoomPanel | null }>();
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const code = getSpaceJoinCode(space);
  const archived = isSpaceRoomArchived(space);
  const closed = isSpaceRoomClosed(space) || archived;
  const canChangeClosure = isOwner && canChangeSpaceRoomClosure(space);
  const canChangeArchive = isOwner && canChangeSpaceRoomArchive(space);
  const canChangeRoomStatus = canChangeClosure || canChangeArchive;
  const openPanel = selection?.closed === closed ? selection.panel : closed && canChangeRoomStatus ? "status" : null;
  const canAddMembers = canManageMembers && !closed;
  const canRecoverPreviousRoom = archived && privatePupilCodeVisible && isOwner && space.schoolId == null
    && supportsRoomAccountRequests(space);
  const canReviewAdmissions = canManageMembers && (canRecoverPreviousRoom || (!archived && (showAccountRequests || showCodeRequests)));
  const memberView = openPanel === "members" || (openPanel === "add" && canAddMembers)
    || (openPanel === "admissions" && canReviewAdmissions) ? openPanel : null;
  const lessonAiFeedbackDisabled = isLessonAiFeedbackDisabled(space);
  const writingAiDisabled = isWritingAiDisabled(space);
  const roomName = String(space.title ?? "");
  const title = roomName.trim() || t("list.untitled");
  const basePath = `/${locale}/teacher/spaces/${spaceId}`;
  const spacesHref = `/${locale}/teacher/spaces?area=${area}`;

  function togglePanel(panel: RoomPanel) {
    setSelection({ closed, panel: openPanel === panel ? null : panel });
  }

  function openAddMembers() {
    setSelection({ closed, panel: "add" });
    addMemberButton.current?.focus();
  }

  function startEditing() {
    setTitleDraft(roomName);
    setNotice(null);
    setEditing(true);
  }

  function finishEditing() {
    setEditing(false);
    requestAnimationFrame(() => editNameButton.current?.focus());
  }

  function cancelEditing() {
    finishEditing();
    setNotice(null);
  }

  async function save(fields: Partial<Pick<SpaceDoc, "title" | "lessonAiFeedbackDisabled" | "writingAiDisabled">>) {
    if (!canControl || busy) return false;

    const noticeArea = fields.title === undefined ? "ai" : "name";
    setBusy(true);
    setNotice(null);
    try {
      await updateDoc(doc(db, "spaces", spaceId), { ...fields, updatedAt: serverTimestamp() });
      setNotice({ area: noticeArea, text: detail(noticeArea === "name" ? "nameSaved" : "saved") });
      return true;
    } catch {
      setNotice({ area: noticeArea, text: detail("saveFailed"), error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveTitle() {
    if (!canControl || busy) return;
    const title = titleDraft.trim();
    if (!title) {
      setNotice({ area: "name", text: t("list.editTitleRequired"), error: true });
      return;
    }

    if (await save({ title })) finishEditing();
  }

  async function copyCode() {
    setNotice(null);
    try {
      await navigator.clipboard.writeText(code);
      setNotice({ area: "code", text: detail("codeCopied") });
    } catch {
      setNotice({ area: "code", text: detail("copyFailed"), error: true });
    }
  }

  function renderNotice(area: Notice["area"]) {
    const message = notice?.area === area ? notice : null;
    return (
      <p role={message?.error ? "alert" : "status"} className={message ? `mb-0 mt-2 text-sm ${message.error ? "text-red-700" : "text-emerald-800"}` : "sr-only"}>
        {message?.text}
      </p>
    );
  }

  return (
    <section className="min-w-0 rounded-2xl border border-solid border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <header>
        <Link href={spacesHref} className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 no-underline hover:underline">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          {detail("backToRooms")}
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <p className="mb-1 mt-0 text-sm font-semibold text-slate-700">{t(space.schoolId == null ? "areas.privateRoom" : "areas.schoolRoom")}</p>
            <div className="flex items-center gap-2">
              <h1 className="m-0 min-w-0 break-words text-2xl font-semibold text-slate-950 sm:text-3xl">{title}</h1>
              {canControl && !archived ? (
                <button
                  ref={editNameButton}
                  type="button"
                  aria-label={detail("editRoomName")}
                  aria-expanded={editing}
                  title={detail("editRoomName")}
                  disabled={busy}
                  onClick={editing ? cancelEditing : startEditing}
                  className={actionClass + " w-11 shrink-0 !p-0"}
                >
                  <Pencil aria-hidden="true" className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            {canControl && !archived && editing ? (
              <form onSubmit={(event) => { event.preventDefault(); void saveTitle(); }} className="mt-3 space-y-2">
                <label htmlFor="space-title" className="block text-sm font-semibold text-slate-900">{t("list.editTitleLabel")}</label>
                <input
                  id="space-title"
                  value={titleDraft}
                  onChange={(event) => setTitleDraft(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Escape" && !busy) cancelEditing(); }}
                  disabled={busy}
                  autoFocus
                  className="box-border min-h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-emerald-700 sm:max-w-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={busy} className={actionClass}>{t(busy ? "list.savingTitle" : "list.saveTitle")}</button>
                  <button type="button" disabled={busy} onClick={cancelEditing} className={actionClass}>{t("list.cancelEditTitle")}</button>
                </div>
              </form>
            ) : null}
            {renderNotice("name")}
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-solid border-emerald-200 bg-emerald-50 px-3 py-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-emerald-900">{detail("roomCode")}</div>
              <div className="break-all font-mono text-xl font-bold leading-tight tracking-wide text-emerald-950">{code || detail("codeMissing")}</div>
            </div>
            <button type="button" disabled={!code || closed} onClick={() => void copyCode()} className={actionClass}>
              <Copy aria-hidden="true" className="h-4 w-4" />
              {t("list.copyCodeTitle")}
            </button>
          </div>
        </div>
        {renderNotice("code")}
      </header>

      <div className="mt-4 border-0 border-t border-solid border-slate-200 pt-4">
        {closed ? <SpaceRoomClosedNotice teaching archived={archived} /> : null}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-expanded={openPanel === "members"} aria-controls={membersPanelId}
            className={actionClass} onClick={() => togglePanel("members")}>
            <Users aria-hidden="true" className="h-4 w-4 shrink-0" />
            {detail("members")}
            <ChevronDown aria-hidden="true" className={openPanel === "members" ? "h-4 w-4 shrink-0 rotate-180" : "h-4 w-4 shrink-0"} />
          </button>
          {canAddMembers ? (
            <button type="button" ref={addMemberButton} aria-expanded={openPanel === "add"} aria-controls={membersPanelId}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              onClick={() => togglePanel("add")}>
              <Plus aria-hidden="true" className="h-4 w-4 shrink-0" />
              {detail("addMember")}
              <ChevronDown aria-hidden="true" className={openPanel === "add" ? "h-4 w-4 shrink-0 rotate-180" : "h-4 w-4 shrink-0"} />
            </button>
          ) : null}
          {user && canReviewAdmissions ? (
            <button type="button" aria-expanded={openPanel === "admissions"} aria-controls={membersPanelId}
              className={actionClass} onClick={() => togglePanel("admissions")}>
              <ClipboardList aria-hidden="true" className="h-4 w-4 shrink-0" />
              {t("list.accessRequests")}
              {openPanel !== "admissions" ? (
                <SpacePendingAdmissionBadge spaceId={spaceId} user={user} showAccountRequests={showAccountRequests}
                  showCodeRequests={showCodeRequests} roomClosed={closed} />
              ) : null}
              <ChevronDown aria-hidden="true" className={openPanel === "admissions" ? "h-4 w-4 shrink-0 rotate-180" : "h-4 w-4 shrink-0"} />
            </button>
          ) : null}
          {!closed || canChangeRoomStatus ? (
            <div className="flex max-w-full flex-wrap items-center gap-2">
              {!closed && (
                <button
                  type="button"
                  aria-expanded={openPanel === "invite"}
                  aria-controls={invitePanelId}
                  disabled={!code}
                  className={actionClass}
                  onClick={() => togglePanel("invite")}
                >
                  <UserPlus aria-hidden="true" className="hidden h-4 w-4 sm:block" />
                  {detail("inviteMembers")}
                  <ChevronDown aria-hidden="true" className={openPanel === "invite" ? "h-4 w-4 rotate-180" : "h-4 w-4"} />
                </button>
              )}
              {canChangeRoomStatus && (
                <button
                  type="button"
                  aria-expanded={openPanel === "status"}
                  aria-controls={roomStatusPanelId}
                  className={actionClass}
                  onClick={() => togglePanel("status")}
                >
                  {detail("roomStatus")}
                  <ChevronDown aria-hidden="true" className={openPanel === "status" ? "h-4 w-4 rotate-180" : "h-4 w-4"} />
                </button>
              )}
            </div>
          ) : null}
        </div>
        <div id={membersPanelId} hidden={!memberView}>
          {user && memberView ? (
            <SpaceMembersContent key={spaceId + ":" + user.uid} spaceId={spaceId}
              view={memberView} onAddMembers={openAddMembers} />
          ) : null}
        </div>
        {!closed && (
          <div id={invitePanelId} hidden={openPanel !== "invite"} className="mt-3 rounded-xl border border-solid border-slate-200 bg-slate-50 p-3">
            <SpaceJoinLinks code={code} printHref={`${basePath}/print`} />
            <p className="mb-0 mt-2 text-sm text-slate-600">{detail("sharedEntrance")}</p>
          </div>
        )}
        {canChangeRoomStatus && (
          <div id={roomStatusPanelId} hidden={openPanel !== "status"} className="mt-3 rounded-xl border border-solid border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-start gap-2">
              {canChangeClosure && <SpaceRoomClosureAction spaceId={spaceId} action={closed ? "reopen" : "close"} />}
              {canChangeArchive && <SpaceRoomClosureAction spaceId={spaceId} action={archived ? "unarchive" : "archive"} />}
            </div>
          </div>
        )}
      </div>

      {canSetLessonAiFeedbackPolicy && space.schoolId == null && !archived ? (
        <details className="group mt-3">
          <summary className={actionClass + " w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden"}>
            <Settings2 aria-hidden="true" className="h-4 w-4 text-emerald-800" />
            {detail("aiSettings")}
            <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180" />
          </summary>
          <div className="mt-2 rounded-xl border border-solid border-slate-200 bg-slate-50 p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <RoomAiSetting
                label={detail("lessonAiFeedback")}
                settingDisabled={lessonAiFeedbackDisabled}
                busy={busy}
                onChange={(disabled) => void save({ lessonAiFeedbackDisabled: disabled })}
              />
              <RoomAiSetting
                label={detail("writingAi")}
                settingDisabled={writingAiDisabled}
                busy={busy}
                onChange={(disabled) => void save({ writingAiDisabled: disabled })}
              />
            </div>
            {renderNotice("ai")}
          </div>
        </details>
      ) : null}
    </section>
  );
}
