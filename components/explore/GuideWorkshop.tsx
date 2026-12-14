"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { useLocale } from "next-intl";
import { LANGUAGES } from "@/lib/languages";
import { speechHeaders } from "@/lib/audio/headers.client";
import {
  AUDIO_TYPES, GUIDE_LEVELS, IMAGE_TYPES, MAX_AUDIO, MAX_GUIDE_FILE, MAX_IMAGE, MAX_STOPS,
  checkedPoint, decodeGuide, emptyGuide, emptyStop, encodeGuide,
  type Guide, type GuideStop, type Point,
} from "@/lib/explore/guide";
import { normalizeExplorePhoto } from "@/lib/explore/media.client";
import type { ExploreMediaOptions } from "@/lib/explore/media";
import GuideViewer from "./GuideViewer";
import ExploreAssignmentForm from "./ExploreAssignmentForm";
import GuideLanguages from "./GuideLanguages";
import { ExploreAudio, ExploreImage } from "./ExploreStopMedia";
import { ExploreRecorder } from "./ExploreRecorder";
import { exploreCopy, type ExploreCopy } from "./copy";
import { spaceExploreCopy } from "./spaceCopy";
import "./explore.css";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

function Coordinates({ point, copy, onChange }: {
  point: Point | null; copy: ExploreCopy; onChange: (point: Point | null) => void;
}) {
  const [lat, setLat] = useState(point?.lat.toString() ?? "");
  const [lng, setLng] = useState(point?.lng.toString() ?? "");
  const [invalid, setInvalid] = useState(false);

  function setPoint() {
    const value = lat.trim() && lng.trim()
      ? checkedPoint(Number(lat.replace(",", ".")), Number(lng.replace(",", "."))) : null;
    setInvalid(!value);
    if (value) onChange(value);
  }

  return (
    <>
      <div className="explore-coordinates">
        <label>{copy.latitude}<input inputMode="decimal" value={lat} onChange={(event) => setLat(event.target.value)} /></label>
        <label>{copy.longitude}<input inputMode="decimal" value={lng} onChange={(event) => setLng(event.target.value)} /></label>
      </div>
      <div className="explore-actions">
        <button type="button" onClick={setPoint}>{copy.setPoint}</button>
        {point && <button type="button" onClick={() => onChange(null)}>{copy.clearPoint}</button>}
      </div>
      {invalid && <p role="alert">{copy.coordinateError}</p>}
    </>
  );
}

function readMedia(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid file"));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type AssignmentMode = {
  initial?: Guide;
  media: ExploreMediaOptions;
  hint: string;
  saveLabel: string;
  submitLabel: string;
  savedLabel: string;
  persist: (guide: Guide, action: "save" | "submit") => Promise<Guide>;
};

type ExampleEditMode = {
  initial: Guide;
  activityTitle: string;
  backHref: string;
  persist: (guide: Guide) => Promise<void>;
};

export default function GuideWorkshop({ assignment, exampleEdit }: { assignment?: AssignmentMode; exampleEdit?: ExampleEditMode }) {
  const locale = useLocale();
  const copy = exploreCopy(locale);
  const spaceCopy = spaceExploreCopy(locale);
  const Container = assignment ? "div" : "main";
  const [guide, setGuide] = useState(() => assignment?.initial ?? exampleEdit?.initial ?? emptyGuide(locale === "pt" ? "pt-BR" : locale));
  const [selected, setSelected] = useState("start");
  const [editing, setEditing] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
  const [position, setPosition] = useState<Point | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingExample, setSavingExample] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [languageBusy, setLanguageBusy] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [showAssignment, setShowAssignment] = useState(false);
  const [assignmentLink, setAssignmentLink] = useState<{ href: string; existing: boolean } | null>(null);
  const assignmentTrigger = useRef<HTMLButtonElement>(null);
  const draftGeneration = useRef(0);
  const stopIndex = Math.max(0, guide.stops.findIndex(({ id }) => id === selected));
  const stop = guide.stops[stopIndex];
  const showImage = !assignment || assignment.media?.image;
  const showAudio = !assignment || assignment.media?.audio;
  const languageOptions = LANGUAGES.some(({ code }) => code === guide.language)
    ? LANGUAGES : [{ code: guide.language, label: guide.language }, ...LANGUAGES];

  function updateGuide(patch: Partial<Guide>) {
    setGuide((current) => ({ ...current, ...patch }));
  }

  function updateStop(id: string, patch: Partial<GuideStop>) {
    setGuide((current) => ({ ...current, stops: current.stops.map((item) => {
      if (item.id !== id) return item;
      const clearAudio = item.generatedAudio && patch.text !== undefined && patch.text !== item.text;
      return { ...item, ...(clearAudio ? { audio: "", generatedAudio: undefined } : {}), ...patch };
    }) }));
  }

  const placeStop = useCallback((point: Point | null) => {
    updateStop(stop.id, { point });
  }, [stop.id]);

  function addStop() {
    const next = emptyStop(crypto.randomUUID());
    setGuide((current) => current.stops.length < MAX_STOPS ? { ...current, stops: [...current.stops, next] } : current);
    setSelected(next.id);
  }

  function moveStop(offset: number) {
    setGuide((current) => {
      const index = current.stops.findIndex(({ id }) => id === stop.id);
      const destination = index + offset;
      if (index < 0 || destination < 0 || destination >= current.stops.length) return current;
      const stops = current.stops.slice();
      [stops[index], stops[destination]] = [stops[destination], stops[index]];
      return { ...current, stops };
    });
  }

  function removeStop() {
    if (guide.stops.length < 2) return;
    setSelected(guide.stops[stopIndex === 0 ? 1 : stopIndex - 1].id);
    const stops = guide.stops.filter(({ id }) => id !== stop.id);
    const translations = Object.fromEntries(Object.entries(guide.translations ?? {})
      .filter(([language]) => stops.some(item => item.translations?.[language])));
    updateGuide({ stops, translations: Object.keys(translations).length ? translations : undefined });
  }

  async function chooseMedia(event: ChangeEvent<HTMLInputElement>, kind: "image" | "audio") {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const image = kind === "image";
    const formats = (image ? IMAGE_TYPES : AUDIO_TYPES).split(",");
    const currentDraft = draftGeneration.current;
    setMediaBusy(true);
    try {
      if (file.size < 1 || file.size > (image ? MAX_IMAGE : MAX_AUDIO) || !formats.includes(file.type)) {
        throw new Error("Unsupported file");
      }
      const source = await readMedia(image && assignment ? await normalizeExplorePhoto(file) : file);
      if (currentDraft === draftGeneration.current) updateStop(stop.id, kind === "audio"
        ? { audio: source, generatedAudio: undefined } : { image: source });
    } catch {
      setMessage(copy.fileError);
    } finally {
      setMediaBusy(false);
    }
  }

  async function openGuide(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    try {
      if (file.size > MAX_GUIDE_FILE) throw new Error("Guide is too large");
      const next = decodeGuide(await file.text());
      if (JSON.stringify(guide) !== JSON.stringify(emptyGuide(guide.language)) && !window.confirm(copy.replace)) return;
      draftGeneration.current++;
      setGuide(next);
      setSelected(next.stops[0].id);
      setPosition(null);
      setMessage(copy.opened);
    } catch {
      setMessage(copy.guideError);
    }
  }

  function downloadGuide() {
    try {
      const url = URL.createObjectURL(new Blob([encodeGuide(guide)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "321explore.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(copy.saved);
    } catch {
      setMessage(copy.guideError);
    }
  }

  async function persistAssignment(action: "save" | "submit") {
    if (!assignment) return;
    setBusy(true);
    setMessage("");
    try {
      setGuide(await assignment.persist(guide, action));
      if (action === "save") setMessage(assignment.savedLabel);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : copy.guideError);
    } finally {
      setBusy(false);
    }
  }

  async function saveExample() {
    if (!exampleEdit || savingExample || languageBusy || mediaBusy || busy) return;
    setSavingExample(true);
    setMessage("");
    try {
      await exampleEdit.persist(guide);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : spaceCopy.unavailable);
    } finally {
      setSavingExample(false);
    }
  }

  async function suggestStops() {
    if (!guide.title.trim()) {
      setMessage(copy.aiTopic);
      return;
    }
    setBusy(true);
    setMessage("");
    const currentDraft = draftGeneration.current;
    try {
      const response = await fetch("/api/explore/draft", {
        method: "POST",
        headers: await speechHeaders(),
        body: JSON.stringify({ topic: guide.title, language: guide.language, level: guide.level }),
      });
      if (!response.ok) throw new Error("Draft request failed");
      const result = await response.json() as { stops: Array<{ title: string; text: string; clue: string }> };
      if (currentDraft !== draftGeneration.current) return;
      const stops = result.stops.map(({ title, text, clue }) => ({ ...emptyStop(crypto.randomUUID()), title, text, clue }));
      setGuide((current) => {
        if (current.language !== guide.language || current.level !== guide.level || current.title !== guide.title) return current;
        const blank = current.stops.length === 1
          && JSON.stringify(current.stops[0]) === JSON.stringify(emptyStop(current.stops[0].id));
        return { ...current, stops: [...(blank ? [] : current.stops), ...stops].slice(0, MAX_STOPS) };
      });
      setMessage(copy.aiDone);
    } catch {
      setMessage(copy.aiError);
    } finally {
      setBusy(false);
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage(copy.locationError);
      return;
    }
    const currentDraft = draftGeneration.current;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (currentDraft !== draftGeneration.current) return;
      const point = checkedPoint(coords.latitude, coords.longitude);
      if (point) setPosition(point);
      setMessage(point ? "" : copy.locationError);
    }, () => setMessage(copy.locationError), { timeout: 10_000, maximumAge: 0 });
  }

  return (
    <Container className={assignment ? "explore-workshop" : "explore"}>
      <header className="explore-header explore-no-print">
        <div>
          {assignment ? <h2 className="text-xl font-bold">{copy.edit}</h2> : <h1>{exampleEdit ? spaceCopy.editExample : "321explore"}</h1>}
          <p>{exampleEdit?.activityTitle ?? assignment?.hint ?? copy.intro}</p>
        </div>
        <div className="explore-actions">
          <button type="button" disabled={savingExample} aria-pressed={editing} onClick={() => setEditing(true)}>{copy.edit}</button>
          <button type="button" aria-pressed={!editing} disabled={languageBusy || savingExample} onClick={() => setEditing(false)}>{copy.view}</button>
        </div>
      </header>
      <div className="explore-toolbar explore-no-print">
        {!assignment && !exampleEdit && <p>{copy.pilot}</p>}
        <div className="explore-actions">
          {assignment ? <>
            <button type="button" disabled={busy || mediaBusy || micActive} onClick={() => persistAssignment("save")}>{assignment.saveLabel}</button>
            <button type="button" disabled={busy || mediaBusy || micActive} onClick={() => persistAssignment("submit")}>{assignment.submitLabel}</button>
          </> : exampleEdit ? <>
            {!savingExample && <Link className="explore-file" href={exampleEdit.backHref}>{spaceCopy.backTask}</Link>}
            <button type="button" disabled={busy || mediaBusy || languageBusy || savingExample} onClick={saveExample}>
              {savingExample ? spaceCopy.savingExample : spaceCopy.saveExample}
            </button>
          </> : <>
            <label className="explore-file">{copy.open}<input type="file" accept=".json,application/json" disabled={languageBusy} onChange={openGuide} /></label>
            <button type="button" disabled={languageBusy} onClick={downloadGuide}>{copy.save}</button>
            <button type="button" ref={assignmentTrigger} aria-expanded={showAssignment} disabled={busy || mediaBusy || languageBusy}
              onClick={() => setShowAssignment(true)}>{spaceCopy.useInSpaces}</button>
            {!editing && <button type="button" onClick={() => window.print()}>{copy.print}</button>}
          </>}
        </div>
      </div>
      <p className="explore-status explore-no-print" role="status">{message}</p>
      {!assignment && showAssignment && <ExploreAssignmentForm guide={guide}
        onCancel={() => { setShowAssignment(false); assignmentTrigger.current?.focus(); }}
        onCreated={(spaceId, activityId, existing = false) => {
          setAssignmentLink({ href: `/${locale}/321explore/spaces/${encodeURIComponent(spaceId)}?activity=${encodeURIComponent(activityId)}`, existing });
          setShowAssignment(false);
        }} />}
      {assignmentLink && !showAssignment && <div className="explore-actions explore-no-print" role="status">
        <p>{assignmentLink.existing ? spaceCopy.exampleReady : spaceCopy.assignmentReady}</p>
        <Link className="explore-file" href={assignmentLink.href} target="_blank" rel="noopener">{spaceCopy.openAssignment}</Link>
      </div>}
      {editing ? (
        <fieldset className="explore-editor explore-no-print" disabled={languageBusy || savingExample || Boolean(assignment && busy)}>
          <section className="explore-panel">
            <h2>{copy.details}</h2>
            <label>{copy.title}<input disabled={busy} maxLength={120} value={guide.title} onChange={(event) => updateGuide({ title: event.target.value })} /></label>
            <label>{copy.description}<textarea maxLength={1000} rows={3} value={guide.description} onChange={(event) => updateGuide({ description: event.target.value })} /></label>
            <div className="explore-coordinates">
              <label>{copy.language}<select disabled={busy || Boolean(Object.keys(guide.translations ?? {}).length)} value={guide.language} onChange={(event) => updateGuide({
                language: event.target.value,
                stops: guide.stops.map(item => item.generatedAudio ? { ...item, audio: "", generatedAudio: undefined } : item),
              })}>
                {languageOptions.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select></label>
              <label>{copy.level}<select disabled={busy} value={guide.level} onChange={(event) => updateGuide({ level: GUIDE_LEVELS[event.target.selectedIndex] })}>
                {GUIDE_LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select></label>
            </div>
            {!assignment && <button type="button" disabled={busy || guide.stops.length > MAX_STOPS - 3} onClick={suggestStops}>{busy ? copy.aiBusy : copy.ai}</button>}
            <h2>{copy.stops}</h2>
            <ol className="explore-stop-list">
              {guide.stops.map((item, index) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === stop.id} onClick={() => setSelected(item.id)}>
                    <span className="explore-number">{index + 1}</span>{item.title.trim() || copy.stop}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" disabled={busy || guide.stops.length >= MAX_STOPS} onClick={addStop}>{copy.add}</button>
          </section>
          <section className="explore-panel">
            <div className="explore-stop-heading">
              <h2>{copy.stop} {stopIndex + 1}</h2>
              <div className="explore-actions">
                <button type="button" disabled={!stopIndex} onClick={() => moveStop(-1)}>{copy.up}</button>
                <button type="button" disabled={stopIndex === guide.stops.length - 1} onClick={() => moveStop(1)}>{copy.down}</button>
                <button type="button" disabled={guide.stops.length === 1} onClick={removeStop}>{copy.remove}</button>
              </div>
            </div>
            <label>{copy.stopTitle}<input maxLength={120} value={stop.title} onChange={(event) => updateStop(stop.id, { title: event.target.value })} /></label>
            <label>{copy.text}<textarea maxLength={4000} rows={5} value={stop.text} onChange={(event) => updateStop(stop.id, { text: event.target.value })} /></label>
            {(showImage || showAudio) && <div className="explore-media">
              {showImage && <div>
                <label>{copy.image}<input type="file" accept={IMAGE_TYPES} disabled={mediaBusy || micActive} onChange={(event) => chooseMedia(event, "image")} /></label>
                {stop.image && <>
                  {(assignment || exampleEdit) && <ExploreImage source={stop.image} alt={stop.imageAlt} />}
                  <label>{copy.alt}<input maxLength={250} value={stop.imageAlt} onChange={(event) => updateStop(stop.id, { imageAlt: event.target.value })} /></label>
                  <button type="button" onClick={() => updateStop(stop.id, { image: "", imageAlt: "" })}>{copy.removeMedia}</button>
                </>}
              </div>}
              {showAudio && <div>
                <label>{copy.audio}<input type="file" accept={AUDIO_TYPES} disabled={mediaBusy || micActive} onChange={(event) => chooseMedia(event, "audio")} /></label>
                {assignment && <ExploreRecorder key={stop.id} copy={copy} onActive={setMicActive} onRecord={async blob => {
                  if (blob.size > MAX_AUDIO) throw new Error("Recording too large");
                  updateStop(stop.id, { audio: await readMedia(blob) });
                }} />}
                {stop.audio && <>
                  <ExploreAudio source={stop.audio} copy={copy} />
                  <button type="button" onClick={() => updateStop(stop.id, { audio: "", generatedAudio: undefined })}>{copy.removeMedia}</button>
                </>}
              </div>}
            </div>}
            <label>{copy.clue}<textarea maxLength={600} rows={2} value={stop.clue} onChange={(event) => updateStop(stop.id, { clue: event.target.value })} /></label>
            {stop.clue && <label>{copy.answer}<input maxLength={300} value={stop.answer} onChange={(event) => updateStop(stop.id, { answer: event.target.value })} /></label>}
            {!assignment && <GuideLanguages key={JSON.stringify([draftGeneration.current, guide.language])} guide={guide} stop={stop}
              copy={copy} mediaBusy={mediaBusy || busy} onChange={setGuide} onBusy={setLanguageBusy} />}
            <Coordinates key={JSON.stringify([stop.id, stop.point])} point={stop.point} copy={copy} onChange={placeStop} />
            <button type="button" onClick={() => setMapOpen((open) => !open)}>{mapOpen ? copy.hideMap : copy.showMap}</button>
            {mapOpen && <GuideMap stops={guide.stops} onPick={placeStop} label={copy.mapLabel} idle={copy.place} unavailable={copy.mapError} />}
          </section>
        </fieldset>
      ) : (
        <>
          <div className="explore-view-map explore-no-print">
            <div className="explore-actions">
              <button type="button" onClick={() => setMapOpen((open) => !open)}>{mapOpen ? copy.hideMap : copy.showMap}</button>
              {mapOpen && <button type="button" onClick={locate}>{copy.location}</button>}
            </div>
            {mapOpen && <GuideMap stops={guide.stops} position={position} label={copy.mapLabel} idle={copy.mapView} unavailable={copy.mapViewError} />}
          </div>
          <GuideViewer guide={guide} copy={copy} />
        </>
      )}
    </Container>
  );
}
