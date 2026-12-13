"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { speechHeaders } from "@/lib/audio/headers.client";
import { MAX_GUIDE_FILE, type Guide } from "@/lib/explore/guide";
import { withExploreUploads } from "@/lib/explore/media.client";
import { readRoomGuide, type ExploreReviewAction, type ExploreRoom, type ExploreSubmission, type ExploreTask } from "@/lib/explore/room";
import { useUserProfile } from "@/lib/useUserProfile";
import GuideViewer from "./GuideViewer";
import GuideWorkshop from "./GuideWorkshop";
import { exploreCopy } from "./copy";
import { spaceExploreCopy } from "./spaceCopy";
import "./explore.css";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

type Props = { spaceId: string; activityId?: string; subId?: string };

async function roomRequest<T>(url: string, signal?: AbortSignal, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    headers: await speechHeaders(),
    cache: "no-store",
    signal,
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "unavailable");
  return data as T;
}

function SpaceGuide({ guide }: { guide: Guide }) {
  const copy = exploreCopy(useLocale());
  const [showMap, setShowMap] = useState(false);
  const mapped = guide.stops.some(stop => stop.point);
  return (
    <>
      {mapped && <div className="explore-view-map explore-no-print">
        <button type="button" aria-expanded={showMap} onClick={() => setShowMap(!showMap)}>{showMap ? copy.hideMap : copy.showMap}</button>
        {showMap && <GuideMap stops={guide.stops} label={copy.mapLabel} idle={copy.mapView} unavailable={copy.mapViewError} />}
      </div>}
      <GuideViewer guide={guide} copy={copy} />
    </>
  );
}

function SpaceExploreRoom({ spaceId, activityId, subId }: Props) {
  const locale = useLocale();
  const copy = spaceExploreCopy(locale);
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
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [example, setExample] = useState<Guide | null>(null);
  const [readingExample, setReadingExample] = useState(false);
  const createId = useRef<string | null>(null);
  const [allowImage, setAllowImage] = useState(false);
  const [allowAudio, setAllowAudio] = useState(false);
  const [showExample, setShowExample] = useState(false);

  function localError(error: unknown) {
    const code = error instanceof Error ? error.message : "";
    if (["unauthenticated", "forbidden", "not_found"].includes(code)) return copy.noAccess;
    if (code === "revision_conflict") return copy.conflict;
    if (code === "room_closed") return copy.closed;
    if (code === "guide_incomplete") return copy.invalidGuide;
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

  async function importExample(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setMessage("");
    setExample(null);
    setReadingExample(true);
    try {
      if (file.size > MAX_GUIDE_FILE) {
        setMessage(copy.fileTooLarge);
        return;
      }
      setExample(readRoomGuide(JSON.parse(await file.text()), true, "inline"));
    } catch (error) {
      setMessage(error instanceof Error && error.message === "guide_incomplete" ? copy.invalidGuide : copy.invalidFile);
    } finally {
      setReadingExample(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || readingExample) return;
    setBusy(true);
    setMessage("");
    const id = createId.current ??= crypto.randomUUID();
    const createTask = (attachedExample: Guide | null) => roomRequest<{ id: string }>(api, undefined, {
      action: "create", activityId: id, title, instructions, example: attachedExample, allowImage, allowAudio,
    });
    try {
      const created = example ? await withExploreUploads(example, { spaceId, activityId: id }, createTask) : await createTask(null);
      router.push(taskLink(created.id));
    } catch (error) {
      // A response can be lost after the activity and file references have committed.
      const exists = await roomRequest<ExploreTask>(`${api}?activity=${id}`).then(() => true, () => false);
      if (exists) router.push(taskLink(id));
      else setMessage(localError(error));
    } finally {
      setBusy(false);
    }
  }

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
  return (
    <main className="explore">
      <header className="explore-header explore-no-print">
        <div>
          <p className="explore-eyebrow">321explore · {data?.title ?? "Spaces"}</p>
          <h1>{subId && task?.review ? copy.pupil : task?.activity.title ?? copy.heading}</h1>
          {task && !subId && <p className="whitespace-pre-wrap">{task.activity.instructions}</p>}
        </div>
        {data && <Link className="explore-file" href={subId && activityId ? taskLink(activityId) : task ? base : roomLink}>
          {subId ? copy.backTask : task ? copy.backTasks : copy.backRoom}
        </Link>}
      </header>
      <p className="explore-status explore-no-print" role="status">{message || (!data ? copy.loading : data.readOnly ? copy.closed : "")}</p>

      {collection && <div className="explore-space-stack">
        {teacher && !data?.readOnly && <form className="explore-panel" aria-busy={busy || readingExample} onSubmit={create}>
          <h2>{copy.create}</h2>
          <label>{copy.title}<input required disabled={busy} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} /></label>
          <label>{copy.instructions}<textarea required disabled={busy} rows={4} maxLength={2400} value={instructions} onChange={event => setInstructions(event.target.value)} /></label>
          <label className="explore-choice"><input type="checkbox" disabled={busy} checked={allowImage} onChange={event => setAllowImage(event.target.checked)} />{copy.allowImage}</label>
          <label className="explore-choice"><input type="checkbox" disabled={busy} checked={allowAudio} onChange={event => setAllowAudio(event.target.checked)} />{copy.allowAudio}</label>
          <label>{copy.attach}<input type="file" accept=".json,application/json" disabled={busy || readingExample} onChange={importExample} /></label>
          {example && <div className="explore-actions"><span>{example.title}</span><button type="button" disabled={busy} onClick={() => setExample(null)}>{copy.remove}</button></div>}
          <button type="submit" disabled={busy || readingExample}>{busy ? copy.assigning : copy.create}</button>
        </form>}
        <section className="explore-panel">
          <h2>{copy.heading}</h2>
          {collection.length ? <ul className="explore-space-links">
            {collection.map(item => <li key={item.id}><Link href={taskLink(item.id)}>{item.title}</Link></li>)}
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
          <button type="button" aria-expanded={showExample} onClick={() => setShowExample(!showExample)}>{showExample ? copy.hideExample : copy.example}</button>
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
          <h2>{teacher ? copy.submissions : copy.sharedGuides}</h2>
          {task.visible.length ? <ul className="explore-space-links">
            {task.visible.map(item => <li key={item.id}>
              <Link href={`${taskLink(task.activity.id)}&submission=${item.id}`}>{item.title}</Link>
              {teacher && <small>{[item.displayName, copy[item.status]].filter(Boolean).join(" · ")}</small>}
            </li>)}
          </ul> : <p>{teacher ? copy.noneSubmitted : copy.noneShared}</p>}
        </section>
      </div>}
    </main>
  );
}

export default function SpaceExplore(props: Props) {
  const { user } = useUserProfile();
  if (!user) return null;
  return <SpaceExploreRoom key={JSON.stringify([user.uid, props.spaceId, props.activityId, props.subId])} {...props} />;
}
