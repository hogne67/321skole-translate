"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, Copy, Pencil, Printer, Settings2, Users } from "lucide-react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useLocale, useTranslations } from "next-intl";
import SpaceJoinLinks from "./SpaceJoinLinks";
import SpaceRoomClosureAction from "./SpaceRoomClosureAction";
import SpaceRoomClosedNotice from "./SpaceRoomClosedNotice";
import { db } from "@/lib/firebase";
import { getSpaceJoinCode } from "@/lib/spaceCode";
import { isLessonAiFeedbackDisabled } from "@/lib/security/lessonAiFeedbackPolicy";
import { isWritingAiDisabled } from "@/lib/security/writingAiPolicy";
import type { SpaceDoc } from "@/lib/spacesClient";
import { canChangeSpaceRoomArchive, canChangeSpaceRoomClosure, isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import type { TeacherSpaceArea } from "@/lib/teacherSpaceArea";

const actionClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-solid border-slate-300 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-800 no-underline hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
type Notice = { area: "code" | "name" | "ai"; text: string; error?: boolean };

export default function SpaceAdministration({ spaceId, space, area, canControl, canSetLessonAiFeedbackPolicy, isOwner }: {
  spaceId: string;
  space: SpaceDoc;
  area: TeacherSpaceArea;
  canControl: boolean;
  isOwner: boolean;
  canSetLessonAiFeedbackPolicy: boolean;
}) {
  const t = useTranslations("spaces");
  const detail = useTranslations("spaceDetail.administration");
  const locale = useLocale();
  const editNameButton = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const code = getSpaceJoinCode(space);
  const archived = isSpaceRoomArchived(space);
  const closed = isSpaceRoomClosed(space) || archived;
  const lessonAiFeedbackDisabled = isLessonAiFeedbackDisabled(space);
  const writingAiDisabled = isWritingAiDisabled(space);
  const roomName = String(space.title ?? "");
  const title = roomName.trim() || t("list.untitled");
  const basePath = `/${locale}/teacher/spaces/${spaceId}`;
  const spacesHref = `/${locale}/teacher/spaces?area=${area}`;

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
                  className={actionClass + " w-10 shrink-0 !p-0"}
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
        <SpaceJoinLinks code={code} sharingDisabled={closed}>
          <Link href={`${basePath}/members`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white no-underline hover:bg-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            <Users aria-hidden="true" className="h-4 w-4" />
            {detail("members")}
          </Link>
          {!closed ? (
            <Link href={`${basePath}/print`} className={actionClass}>
              <Printer aria-hidden="true" className="h-4 w-4" />
              {t("list.printRoom")}
            </Link>
          ) : null}
          {isOwner && canChangeSpaceRoomClosure(space) ? (
            <SpaceRoomClosureAction spaceId={spaceId} action={closed ? "reopen" : "close"} />
          ) : null}
          {isOwner && canChangeSpaceRoomArchive(space) ? (
            <SpaceRoomClosureAction spaceId={spaceId} action={archived ? "unarchive" : "archive"} />
          ) : null}
        </SpaceJoinLinks>
        {!closed ? <p className="mb-0 mt-2 text-sm text-slate-600">{detail("sharedEntrance")}</p> : null}
      </div>

      {canSetLessonAiFeedbackPolicy && !archived ? (
        <details className="group mt-3">
          <summary className={actionClass + " w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden"}>
            <Settings2 aria-hidden="true" className="h-4 w-4 text-emerald-800" />
            {detail("aiSettings")}
            <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180" />
          </summary>
          <div className="mt-2 grid gap-2 rounded-xl border border-solid border-slate-200 bg-slate-50 p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input type="checkbox" checked={lessonAiFeedbackDisabled} disabled={busy}
                onChange={(event) => void save({ lessonAiFeedbackDisabled: event.target.checked })} />
              {detail("disableLessonAiFeedback")}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <input type="checkbox" checked={writingAiDisabled} disabled={busy}
                onChange={(event) => void save({ writingAiDisabled: event.target.checked })} />
              {detail("disableWritingAi")}
            </label>
            {renderNotice("ai")}
          </div>
        </details>
      ) : null}
    </section>
  );
}
