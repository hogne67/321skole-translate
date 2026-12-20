"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Guide } from "@/lib/explore/guide";
import { withExploreUploads } from "@/lib/explore/media.client";
import { readRoomGuide, type ExploreReviewAction, type ExploreRoom, type ExploreSubmission, type ExploreTask } from "@/lib/explore/room";
import { attachExploreExample, roomRequest } from "@/lib/explore/room.client";
import { useUserProfile } from "@/lib/useUserProfile";
import GuideViewer from "./GuideViewer";
import ExploreAssignmentForm from "./ExploreAssignmentForm";
import { outdoorCopy } from "./outdoorCopy";
import GuideWorkshop from "./GuideWorkshop";
import { exploreCopy } from "./copy";
import { spaceExploreCopy } from "./spaceCopy";
import { tourShareCopy } from "./tourShareCopy";
import "./explore.css";

type Props = { spaceId: string; activityId?: string; subId?: string; editExample?: boolean };

function SpaceGuide({ guide }: { guide: Guide }) {
  const copy = exploreCopy(useLocale());
  return <GuideViewer guide={guide} copy={copy} />;
}

function SpaceExploreRoom({ spaceId, activityId, subId, editExample }: Props) {
  const locale = useLocale();
  const copy = spaceExploreCopy(locale);
  const share = tourShareCopy(locale);
  const router = useRouter();
  const base = `/${locale}/321explore/spaces/${spaceId}`;
  const api = `/api/explore/spaces/${spaceId}`;
  const search = new URLSearchParams();
  if (activityId) search.set("activity", activityId);
  if (subId) search.set("submission", subId);
  const dataApi = `${api}?${search}`;
  const taskLink = (id: string) => `${base}?activity=${id}`;
  const [data, setData] = useState<ExploreRoom | ExploreTask | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [confirmRemoveExample, setConfirmRemoveExample] = useState(false);

  function localError(error: unknown) {
    const code = error instanceof Error ? error.message : "";
    if (["unauthenticated", "forbidden", "not_found"].includes(code)) return copy.noAccess;
    if (code === "revision_conflict") return copy.conflict;
    if (code === "room_closed") return copy.closed;
    if (code === "guide_incomplete") return task?.activity.mode === "walk" ? share.invalid : copy.invalidGuide;
    if (code === "guide_media" || code === "media_upload") return copy.mediaSaveError;
    return copy.unavailable;
  }

  useEffect(() => {
    const abort = new AbortController();
    roomRequest<ExploreRoom | ExploreTask>(dataApi, abort.signal).then(
      result => { if (!abort.signal.aborted) setData(result); },
      error => {
        if (!abort.signal.aborted) {
          setMessage(["unauthenticated", "forbidden", "not_found"].includes(error?.message) ? copy.noAccess : copy.unavailable);
        }
      },
    );
    return () => abort.abort();
  }, [dataApi, copy.noAccess, copy.unavailable]);

  async function persist(guide: Guide, action: "save" | "submit") {
    if (!data || !("activity" in data) || !data.ownId) throw new Error(copy.noAccess);
    try {
      const scope = { spaceId, activityId: data.activity.id, submissionId: data.ownId };
      const own = await withExploreUploads(guide, scope, uploaded => roomRequest<ExploreSubmission>(api, undefined, {
        action, activityId: scope.activityId, revision: data.own?.revision ?? 0, guide: uploaded,
      }));
      setData({ ...data, own });
      return own.guide;
    } catch (error) {
      throw new Error(localError(error));
    }
  }

  async function review(action: ExploreReviewAction) {
    if (!data || !("activity" in data) || !data.review || !activityId || !subId) return;
    setBusy(true);
    setMessage("");
    try {
      await roomRequest(api, undefined, { action, activityId, subId, revision: data.review.revision });
      if (action === "return") {
        router.push(taskLink(activityId));
      } else {
        try { setData(await roomRequest<ExploreTask>(dataApi)); }
        catch { router.push(taskLink(activityId)); }
      }
    } catch (error) {
      setMessage(localError(error));
    } finally {
      setBusy(false);
    }
  }

  const task = data && "activity" in data ? data : null;
  const collection = data && "activities" in data ? data.activities : null;
  const teacher = data?.role === "teacher";
  const roomLink = `/${locale}/${teacher ? "teacher" : "student"}/spaces/${spaceId}`;
  const canManageExample = teacher && !subId && Boolean(task?.activity.example) && !task?.readOnly && task?.exampleRevision !== undefined;

  async function removeExample() {
    if (!task || !canManageExample || !confirmRemoveExample || busy) return;
    const writeId = crypto.randomUUID();
    setBusy(true);
    setMessage("");
    try {
      const { revision } = await roomRequest<{ revision: number }>(api, undefined, {
        action: "remove_example", activityId: task.activity.id, revision: task.exampleRevision, writeId,
      });
      setData({ ...task, activity: { ...task.activity, example: null }, exampleRevision: revision, exampleWriteId: writeId });
      setShowExample(false);
      setMessage(copy.exampleRemoved);
    } catch (error) {
      const current = await roomRequest<ExploreTask>(dataApi).catch(() => null);
      if (current) setData(current);
      if (current?.activity.example === null) {
        setShowExample(false);
        setMessage(copy.exampleRemoved);
      } else {
        setMessage(localError(error));
      }
    } finally {
      setConfirmRemoveExample(false);
      setBusy(false);
    }
  }

  if (editExample && task?.activity.example && canManageExample && task.exampleRevision !== undefined) {
    const revision = task.exampleRevision;
    return <GuideWorkshop exampleEdit={{
      initial: task.activity.example,
      activityTitle: task.activity.title,
      backHref: taskLink(task.activity.id),
      persist: async guide => {
        try {
          const candidate = readRoomGuide(guide, true, "mixed", task.activity.mode);
          await attachExploreExample(spaceId, task.activity.id, candidate, revision, true);
          router.push(taskLink(task.activity.id));
        } catch (error) {
          throw new Error(localError(error));
        }
      },
    }} />;
  }
  const editBlocked = editExample && data
    ? data.readOnly ? copy.closed : !teacher || !task || subId ? copy.noAccess : copy.noExampleToEdit
    : "";

  if (task?.activity.mode === "walk") {
    const { activity } = task;
    return (
      <main className="explore explore-space-walk">
        <nav className="explore-toolbar explore-no-print">
          <Link className="explore-file" href={roomLink}>
            <ArrowLeft size={16} aria-hidden />{copy.backRoom}
          </Link>
          {canManageExample && <Link className="explore-file" href={`${taskLink(activity.id)}&edit=guide`}>{copy.editExample}</Link>}
        </nav>
        <h1 dir="auto" className={activity.title === activity.example?.title.trim() ? "sr-only" : "explore-walk-task-title"}>
          {activity.title}
        </h1>
        {activity.instructions && <p className="explore-walk-note" dir="auto">{activity.instructions}</p>}
        {(editBlocked || task.readOnly) && <p role="status">{editBlocked || copy.closed}</p>}
        {activity.example ? <SpaceGuide guide={activity.example} /> : <p role="alert">{copy.unavailable}</p>}
      </main>
    );
  }

  return (
    <main className="explore">
      <header className="explore-header explore-no-print">
        <div>
          <p className="explore-eyebrow">{outdoorCopy(locale).title} · {data?.title ?? "Spaces"}</p>
          <h1>{subId && task?.review ? copy.pupil : task?.activity.title ?? copy.heading}</h1>
          {task && !subId && <p className="whitespace-pre-wrap">{task.activity.instructions}</p>}
        </div>
        {data && <Link className="explore-file" href={subId && activityId ? taskLink(activityId) : task && teacher ? base : roomLink}>
          {subId ? copy.backTask : task && teacher ? copy.backTasks : copy.backRoom}
        </Link>}
      </header>
      <p className="explore-status explore-no-print" role="status">{message || editBlocked || (!data ? copy.loading : data.readOnly ? copy.closed : "")}</p>

      {collection && <div className="explore-space-stack">
        {teacher && !data?.readOnly && <ExploreAssignmentForm spaceId={spaceId} onCreated={(_, id) => router.push(taskLink(id))} />}
        <section className="explore-panel">
          <h2>{copy.heading}</h2>
          {collection.length ? <ul className="explore-space-links">
            {collection.map(item => <li key={item.id}><Link href={taskLink(item.id)}>{item.title}</Link>
              {item.mode === "walk" && <small>{share.walk}</small>}
            </li>)}
          </ul> : <p>{copy.empty}</p>}
        </section>
      </div>}

      {task?.review && <>
        {teacher && <div className="explore-toolbar explore-no-print">
          <p>{copy[task.review.status]}</p>
          {!task.readOnly && <div className="explore-actions">
            {task.review.status === "shared"
              ? <button type="button" disabled={busy} onClick={() => review("unshare")}>{copy.unshare}</button>
              : <>
                <button type="button" disabled={busy} onClick={() => review("share")}>{copy.share}</button>
                <button type="button" disabled={busy} onClick={() => review("return")}>{copy.return}</button>
              </>}
          </div>}
        </div>}
        <SpaceGuide guide={task.review.guide} />
      </>}

      {task && !subId && <div className="explore-space-stack">
        {task.activity.example && <section className="explore-panel">
          <div className="explore-actions">
            <button type="button" aria-expanded={showExample} onClick={() => setShowExample(!showExample)}>{showExample ? copy.hideExample : copy.example}</button>
            {canManageExample && <Link className="explore-file" href={`${taskLink(task.activity.id)}&edit=guide`}>{copy.editExample}</Link>}
            {canManageExample && <button type="button" aria-expanded={confirmRemoveExample} disabled={busy}
              onClick={() => setConfirmRemoveExample(open => !open)}>{copy.removeExample}</button>}
          </div>
          {canManageExample && confirmRemoveExample && <div role="group" aria-label={copy.removeExample}>
            <p>{copy.removeExamplePrompt.replace("{title}", () => task.activity.example?.title || copy.unnamedExample)}</p>
            <div className="explore-actions">
              <button type="button" disabled={busy} onClick={removeExample}>{busy ? copy.removingExample : copy.confirmRemoveExample}</button>
              <button type="button" disabled={busy} onClick={() => setConfirmRemoveExample(false)}>{copy.cancel}</button>
            </div>
          </div>}
          {showExample && <SpaceGuide guide={task.activity.example} />}
        </section>}
        {!teacher && <>
          {!task.readOnly && (!task.own || task.own.status === "draft") && <GuideWorkshop assignment={{
            initial: task.own?.guide,
            media: task.activity.media,
            hint: copy.instructionsHint,
            saveLabel: copy.save,
            submitLabel: copy.submit,
            savedLabel: copy.saved,
            persist,
          }} />}
          {task.own && (task.readOnly || task.own.status !== "draft") && <section className="explore-panel">
            <h2>{copy.own}</h2>
            <p>{copy[task.own.status]}</p>
            <SpaceGuide guide={task.own.guide} />
          </section>}
        </>}
        <section className="explore-panel">
          <h2>{teacher ? copy.progress : copy.sharedGuides}</h2>
          {task.visible.length ? <ul className="explore-space-links">
            {task.visible.map(item => <li key={item.id}>
              {item.status === "draft" ? (
                <span>{[item.displayName, copy.started].filter(Boolean).join(" · ")}</span>
              ) : (
                <>
                  <Link href={`${taskLink(task.activity.id)}&submission=${item.id}`}>{item.title}</Link>
                  {teacher && <small>{[item.displayName, copy[item.status]].filter(Boolean).join(" · ")}</small>}
                </>
              )}
            </li>)}
          </ul> : <p>{teacher ? copy.noneStarted : copy.noneShared}</p>}
        </section>
      </div>}
    </main>
  );
}

export default function SpaceExplore(props: Props) {
  const { user } = useUserProfile();
  if (!user) return null;
  return <SpaceExploreRoom key={JSON.stringify([user.uid, props.spaceId, props.activityId, props.subId, props.editExample])} {...props} />;
}
