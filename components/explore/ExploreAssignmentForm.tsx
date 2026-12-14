"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocale } from "next-intl";
import { MAX_GUIDE_FILE, type Guide } from "@/lib/explore/guide";
import { readRoomGuide, type ExploreActivityChoice, type ExploreDestination, type ExploreRoom } from "@/lib/explore/room";
import { attachExploreExample, createExploreAssignment, roomRequest } from "@/lib/explore/room.client";
import { spaceExploreCopy } from "./spaceCopy";

type Props = { onCreated: (spaceId: string, activityId: string, existing?: boolean) => void } & (
  { spaceId: string; guide?: never; onCancel?: never } |
  { spaceId?: never; guide: Guide; onCancel: () => void }
);

export default function ExploreAssignmentForm({ spaceId, guide, onCancel, onCreated }: Props) {
  const locale = useLocale();
  const copy = spaceExploreCopy(locale);
  const headingId = useId();
  const [rooms, setRooms] = useState<ExploreDestination[] | null>(null);
  const [roomId, setRoomId] = useState("");
  const [existing, setExisting] = useState(false);
  const [roomActivities, setRoomActivities] = useState<{ roomId: string; items: ExploreActivityChoice[] } | null>(null);
  const [activityId, setActivityId] = useState("");
  const [replace, setReplace] = useState(false);
  const [reload, setReload] = useState(0);
  const [title, setTitle] = useState(guide?.title.trim() ?? "");
  const [instructions, setInstructions] = useState("");
  const [allowImage, setAllowImage] = useState(false);
  const [allowAudio, setAllowAudio] = useState(false);
  const [attached, setAttached] = useState<Guide | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  const ids = useRef(new Map<string, string>());
  const direct = spaceId === undefined;
  const activities = roomActivities?.roomId === roomId ? roomActivities.items : null;
  const selected = activities?.find(activity => activity.id === activityId)?.example;
  const replacing = selected != null && selected.title !== null;

  useEffect(() => {
    if (!direct) return;
    const abort = new AbortController();
    roomRequest<{ spaces: ExploreDestination[] }>("/api/explore/spaces", abort.signal).then(({ spaces }) => {
      if (!abort.signal.aborted) setRooms(spaces.sort((a, b) => a.title.localeCompare(b.title, locale)));
    }, () => {
      if (!abort.signal.aborted) setMessage(copy.roomsUnavailable);
    });
    return () => abort.abort();
  }, [direct, copy.roomsUnavailable, locale]);

  useEffect(() => {
    if (!direct || !existing || !roomId) return;
    const abort = new AbortController();
    roomRequest<ExploreRoom>(`/api/explore/spaces/${encodeURIComponent(roomId)}`, abort.signal).then(room => {
      if (abort.signal.aborted) return;
      if (room.role !== "teacher" || room.readOnly) {
        setMessage(room.readOnly ? copy.closed : copy.noAccess);
        return;
      }
      setRoomActivities({ roomId, items: room.activities.filter(activity => activity.example) });
    }, () => {
      if (!abort.signal.aborted) setMessage(copy.unavailable);
    });
    return () => abort.abort();
  }, [direct, existing, roomId, reload, copy.closed, copy.noAccess, copy.unavailable]);

  function resetActivity() {
    setRoomActivities(null);
    setActivityId("");
    setReplace(false);
    setMessage("");
  }

  async function importExample(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setMessage("");
    setAttached(null);
    setReading(true);
    try {
      if (file.size > MAX_GUIDE_FILE) {
        setMessage(copy.fileTooLarge);
        return;
      }
      setAttached(readRoomGuide(JSON.parse(await file.text()), true, "inline"));
    } catch (error) {
      setMessage(error instanceof Error && error.message === "guide_incomplete" ? copy.invalidGuide : copy.invalidFile);
    } finally {
      setReading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const destination = spaceId ?? roomId;
    if (!destination || pending.current || reading || (existing && (!selected || (replacing && !replace)))) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const example = guide ? readRoomGuide(guide, true, "inline") : attached;
      if (existing && example && selected) {
        const updated = await attachExploreExample(destination, activityId, example, selected.revision, replace);
        onCreated(destination, updated.id, true);
      } else {
        const newId = ids.current.get(destination) ?? crypto.randomUUID();
        ids.current.set(destination, newId);
        const created = await createExploreAssignment(destination, newId, example, { title, instructions, allowImage, allowAudio });
        onCreated(destination, created.id);
      }
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (code === "guide_incomplete") setMessage(copy.invalidGuide);
      else if (code === "room_closed") setMessage(copy.closed);
      else if (code === "revision_conflict") {
        if (existing) {
          resetActivity();
          setReload(current => current + 1);
        }
        setMessage(existing ? copy.exampleConflict : copy.conflict);
      }
      else if (code === "guide_media" || code === "media_upload") setMessage(copy.mediaSaveError);
      else if (["unauthenticated", "forbidden", "not_found"].includes(code)) setMessage(copy.noAccess);
      else setMessage(copy.unavailable);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="explore-panel explore-no-print" aria-labelledby={headingId} aria-busy={saving || reading} onSubmit={submit}>
      <h2 id={headingId}>{existing ? copy.attachExisting : copy.create}</h2>
      {direct && <>
        <p><strong>{guide?.title.trim() || copy.unnamedExample}</strong> {copy.exampleAttached}</p>
        {rooms?.length ? <label>{copy.chooseRoom}<select required disabled={saving} value={roomId} onChange={event => { setRoomId(event.target.value); resetActivity(); }}>
          <option value="">{copy.chooseRoom}</option>
          {rooms.map(room => <option key={room.id} value={room.id}>{room.title}</option>)}
        </select></label> : !message && <p role="status">{rooms ? copy.noRooms : copy.loadingRooms}</p>}
        {Boolean(rooms?.length) && <label>{copy.assignmentType}<select disabled={saving} value={existing ? "existing" : "new"}
          onChange={event => { setExisting(event.target.value === "existing"); resetActivity(); }}>
          <option value="new">{copy.newAssignment}</option>
          <option value="existing">{copy.existingAssignment}</option>
        </select></label>}
        {existing && roomId && (activities?.length ? <label>{copy.chooseAssignment}<select required disabled={saving} value={activityId}
          onChange={event => { setActivityId(event.target.value); setReplace(false); setMessage(""); }}>
          <option value="">{copy.chooseAssignment}</option>
          {activities.map(activity => <option key={activity.id} value={activity.id}>{activity.title}</option>)}
        </select></label> : !message && <p role="status">{activities ? copy.empty : copy.loading}</p>)}
        {existing && replacing && <div>
          <p>{copy.currentExample} <strong>{selected?.title || copy.unnamedExample}</strong></p>
          <label className="explore-choice"><input type="checkbox" checked={replace} required disabled={saving}
            onChange={event => setReplace(event.target.checked)} />{copy.confirmReplaceExample}</label>
        </div>}
      </>}
      {!existing && (!direct || Boolean(rooms?.length)) && <>
        <label>{copy.title}<input required disabled={saving} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label>{copy.instructions}<textarea required disabled={saving} rows={4} maxLength={2400} value={instructions} onChange={event => setInstructions(event.target.value)} /></label>
        <label className="explore-choice"><input type="checkbox" disabled={saving} checked={allowImage} onChange={event => setAllowImage(event.target.checked)} />{copy.allowImage}</label>
        <label className="explore-choice"><input type="checkbox" disabled={saving} checked={allowAudio} onChange={event => setAllowAudio(event.target.checked)} />{copy.allowAudio}</label>
        {!direct && <label>{copy.attach}<input type="file" accept=".json,application/json" disabled={saving || reading} onChange={importExample} /></label>}
        {!direct && attached && <div className="explore-actions"><span>{attached.title}</span><button type="button" disabled={saving} onClick={() => setAttached(null)}>{copy.remove}</button></div>}
      </>}
      <div className="explore-actions">
        {(!direct || Boolean(rooms?.length)) && <button type="submit"
          disabled={saving || reading || (direct && !roomId) || (existing && (!selected || (replacing && !replace)))}>
          {existing ? saving ? copy.attachingExample : copy.attachExisting : saving ? copy.assigning : copy.create}
        </button>}
        {onCancel && <button type="button" disabled={saving} onClick={onCancel}>{copy.cancel}</button>}
      </div>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
