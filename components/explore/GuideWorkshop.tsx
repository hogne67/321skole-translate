"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { useLocale } from "next-intl";
import { LANGUAGES } from "@/lib/languages";
import { speechHeaders } from "@/lib/audio/headers.client";
import {
  AUDIO_TYPES, GUIDE_LEVELS, IMAGE_TYPES, MAX_AUDIO, MAX_GUIDE_FILE, MAX_IMAGE, MAX_STOP_RADIUS, MAX_STOPS, MIN_STOP_RADIUS,
  checkedPoint, decodeGuide, emptyGuide, emptyStop, encodeGuide,
  type Guide, type GuideStop, type Point,
} from "@/lib/explore/guide";
import { stopRadius } from "@/lib/explore/arrival";
import { guideLanguage, HEADING_FIELDS, updatePostTranslation, type GuideHeading } from "@/lib/explore/localization";
import { listLocalDrafts, openLocalDraft, saveLocalDraft, type LocalExploreDraft } from "@/lib/explore/localDrafts.client";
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

export default function GuideWorkshop({ assignment, exampleEdit, draftOwner }: {
  assignment?: AssignmentMode; exampleEdit?: ExampleEditMode; draftOwner?: string;
}) {
  const locale = useLocale();
  const copy = exploreCopy(locale);
  const spaceCopy = spaceExploreCopy(locale);
  const Container = assignment ? "div" : "main";
  const [guide, setGuide] = useState(() => assignment?.initial ?? exampleEdit?.initial ?? emptyGuide(locale === "pt" ? "pt-BR" : locale));
  const [selected, setSelected] = useState("start");
  const [tab, setTab] = useState<"guide" | "posts">("guide");
  const [plannedLanguages, setPlannedLanguages] = useState<string[]>([]);
  const [languageToAdd, setLanguageToAdd] = useState("");
  const [postLanguage, setPostLanguage] = useState("");
  const [draft, setDraft] = useState<LocalExploreDraft | null>(null);
  const [drafts, setDrafts] = useState<LocalExploreDraft[] | null>(null);
  const [draftBusy, setDraftBusy] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({ guide, languages: plannedLanguages }));
  const tabId = useId();
  const [editing, setEditing] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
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
  const translationLanguages = [...new Set([...plannedLanguages, ...Object.keys(guide.translations ?? {})])]
    .filter(code => code !== guide.language);
  const target = translationLanguages.includes(postLanguage) ? postLanguage : guide.language;
  const original = target === guide.language;
  const selectedAudio = (original ? stop : stop.translations?.[target])?.audio ?? "";
  const toolbarBusy = busy || mediaBusy || micActive || languageBusy || draftBusy || savingExample;
  const dirty = Boolean(draftOwner && (savedSnapshot.guide !== guide || savedSnapshot.languages !== plannedLanguages));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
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

  function updateTranslatedHeading(language: string, patch: Partial<GuideHeading>) {
    setGuide(current => ({ ...current, translations: {
      ...current.translations,
      [language]: { ...(current.translations?.[language] ?? { title: "", description: "" }), ...patch },
    } }));
  }

  function writeAudio(audio: string) {
    const patch = { audio, generatedAudio: undefined };
    if (original) updateStop(stop.id, patch);
    else setGuide(current => updatePostTranslation(current, stop.id, target, patch));
  }

  function replaceWorkingGuide(next: Guide, languages: string[] = [], openedDraft: LocalExploreDraft | null = null) {
    draftGeneration.current++;
    setGuide(next);
    setPlannedLanguages(languages);
    setLanguageToAdd("");
    setPostLanguage("");
    setDraft(openedDraft);
    setSavedSnapshot({ guide: next, languages });
    setSelected(next.stops[0].id);
    setTab("guide");
    setEditing(true);
    setMapOpen(false);
    setDrafts(null);
    setAssignmentLink(null);
  }

  async function persistLocalDraft() {
    if (!draftOwner || toolbarBusy) return;
    setDraftBusy(true);
    setMessage("");
    try {
      setDraft(await saveLocalDraft(draftOwner, guide, plannedLanguages, draft));
      setSavedSnapshot({ guide, languages: plannedLanguages });
      setDrafts(null);
      setMessage(copy.draftSaved);
    } catch (error) {
      setMessage(error instanceof Error && error.message === "draft_conflict" ? copy.draftConflict : copy.draftError);
    } finally {
      setDraftBusy(false);
    }
  }

  async function toggleDrafts() {
    if (!draftOwner || toolbarBusy) return;
    if (drafts) {
      setDrafts(null);
      return;
    }
    setDraftBusy(true);
    setMessage("");
    try {
      setDrafts(await listLocalDrafts(draftOwner));
    } catch {
      setMessage(copy.draftError);
    } finally {
      setDraftBusy(false);
    }
  }

  async function restoreDraft(id: string) {
    if (!draftOwner || toolbarBusy || (dirty && !window.confirm(copy.unsavedDraft))) return;
    setDraftBusy(true);
    try {
      const opened = await openLocalDraft(draftOwner, id);
      replaceWorkingGuide(opened.guide, opened.languages, opened.draft);
      setMessage(copy.draftOpened);
    } catch {
      setMessage(copy.draftError);
    } finally {
      setDraftBusy(false);
    }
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
    setMessage("");
    try {
      if (file.size < 1 || file.size > (image ? MAX_IMAGE : MAX_AUDIO) || !formats.includes(file.type)) {
        throw new Error("Unsupported file");
      }
      const source = await readMedia(image && assignment ? await normalizeExplorePhoto(file) : file);
      if (currentDraft === draftGeneration.current) {
        if (image) updateStop(stop.id, { image: source });
        else writeAudio(source);
      }
    } catch {
      setMessage(copy.fileError);
    } finally {
      setMediaBusy(false);
    }
  }

  async function openGuide(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || toolbarBusy) return;
    setDraftBusy(true);
    try {
      if (file.size > MAX_GUIDE_FILE) throw new Error("Guide is too large");
      const next = decodeGuide(await file.text());
      if (dirty && !window.confirm(copy.replace)) return;
      replaceWorkingGuide(next);
      setMessage(copy.opened);
    } catch {
      setMessage(copy.guideError);
    } finally {
      setDraftBusy(false);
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
    if (!exampleEdit || savingExample || languageBusy || mediaBusy || busy || micActive) return;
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

  return (
    <Container className={assignment ? "explore-workshop" : "explore"}>
      <header className="explore-header explore-no-print">
        <div>
          {assignment ? <h2 className="text-xl font-bold">{copy.edit}</h2> : <h1>{exampleEdit ? spaceCopy.editExample : "321explore"}</h1>}
          <p>{exampleEdit?.activityTitle ?? assignment?.hint ?? copy.intro}</p>
        </div>
        <div className="explore-actions">
          <button type="button" disabled={toolbarBusy} aria-pressed={editing} onClick={() => setEditing(true)}>{copy.edit}</button>
          <button type="button" aria-pressed={!editing} disabled={toolbarBusy} onClick={() => setEditing(false)}>{copy.view}</button>
        </div>
      </header>
      <div className="explore-toolbar explore-no-print">
        {draftOwner && <p>{dirty ? copy.unsavedChanges : copy.localDrafts}</p>}
        <div className="explore-actions">
          {assignment ? <>
            <button type="button" disabled={busy || mediaBusy || micActive} onClick={() => persistAssignment("save")}>{assignment.saveLabel}</button>
            <button type="button" disabled={busy || mediaBusy || micActive} onClick={() => persistAssignment("submit")}>{assignment.submitLabel}</button>
          </> : exampleEdit ? <>
            {!savingExample && !micActive && <Link className="explore-file" href={exampleEdit.backHref}>{spaceCopy.backTask}</Link>}
            <button type="button" disabled={busy || mediaBusy || languageBusy || savingExample || micActive} onClick={saveExample}>
              {savingExample ? spaceCopy.savingExample : spaceCopy.saveExample}
            </button>
          </> : <>
            {draftOwner && <>
              <button type="button" disabled={toolbarBusy} onClick={persistLocalDraft}>{copy.saveDraft}</button>
              <button type="button" disabled={toolbarBusy} aria-expanded={Boolean(drafts)} onClick={toggleDrafts}>{drafts ? copy.closeDrafts : copy.openDraft}</button>
              <button type="button" disabled={toolbarBusy} onClick={() => {
                if (dirty && !window.confirm(copy.unsavedDraft)) return;
                replaceWorkingGuide(emptyGuide(locale === "pt" ? "pt-BR" : locale));
                setMessage("");
              }}>{copy.newDraft}</button>
            </>}
            <label className="explore-file">{copy.open}<input type="file" accept=".json,application/json" disabled={toolbarBusy} onChange={openGuide} /></label>
            <button type="button" disabled={toolbarBusy} onClick={downloadGuide}>{copy.save}</button>
            <button type="button" ref={assignmentTrigger} aria-expanded={showAssignment} disabled={toolbarBusy}
              onClick={() => setShowAssignment(true)}>{spaceCopy.useInSpaces}</button>
            {!editing && <button type="button" onClick={() => window.print()}>{copy.print}</button>}
          </>}
        </div>
      </div>
      <p className="explore-status explore-no-print" role="status">{message}</p>
      {drafts && <section className="explore-panel explore-drafts explore-no-print" aria-label={copy.openDraft}>
        {drafts.length ? <ul className="explore-space-links">
          {drafts.map(item => <li key={item.id}>
            <button type="button" disabled={toolbarBusy} onClick={() => restoreDraft(item.id)}>
              {item.title || copy.untitled}
            </button>
            <time dateTime={new Date(item.updatedAt).toISOString()}>
              {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(item.updatedAt)}
            </time>
          </li>)}
        </ul> : <p>{copy.emptyDrafts}</p>}
      </section>}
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
        <>
        {!assignment && <div className="explore-tabs explore-no-print" role="tablist" aria-label={copy.workshopTabs}
          onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || toolbarBusy) return;
            event.preventDefault();
            const next = event.key === "Home" ? "guide" : event.key === "End" || tab === "guide" ? "posts" : "guide";
            setTab(next);
            document.getElementById(`${tabId}-tab-${next}`)?.focus();
          }}>
          {(["guide", "posts"] as const).map(item => (
            <button key={item} type="button" role="tab" id={`${tabId}-tab-${item}`}
              aria-controls={`${tabId}-panel`} aria-selected={tab === item} tabIndex={tab === item ? 0 : -1}
              disabled={toolbarBusy} onClick={() => setTab(item)}>
              {item === "guide" ? copy.guideTab : copy.postsTab}
            </button>
          ))}
        </div>}
        <div role={assignment ? undefined : "tabpanel"} id={assignment ? undefined : `${tabId}-panel`}
          aria-labelledby={assignment ? undefined : `${tabId}-tab-${tab}`}>
        <fieldset className={`explore-editor explore-no-print${!assignment && tab === "guide" ? " explore-editor-about" : ""}`}
          disabled={languageBusy || savingExample || draftBusy || Boolean(assignment && busy)}>
          <section className="explore-panel">
            {(assignment || tab === "guide") && <>
            <h2>{assignment ? copy.details : copy.guideTab}</h2>
            <label>{copy.title}<input disabled={busy} maxLength={120} value={guide.title} onChange={(event) => updateGuide({ title: event.target.value })} /></label>
            <label>{copy.description}<textarea maxLength={1000} rows={3} value={guide.description} onChange={(event) => updateGuide({ description: event.target.value })} /></label>
            <div className="explore-coordinates">
              <label>{assignment ? copy.language : copy.originalLanguage}<select disabled={busy || Boolean(Object.keys(guide.translations ?? {}).length)} value={guide.language} onChange={(event) => updateGuide({
                language: event.target.value,
                stops: guide.stops.map(item => item.generatedAudio ? { ...item, audio: "", generatedAudio: undefined } : item),
              })}>
                {languageOptions.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select></label>
              <label>{copy.level}<select disabled={busy} value={guide.level} onChange={(event) => updateGuide({ level: GUIDE_LEVELS[event.target.selectedIndex] })}>
                {GUIDE_LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select></label>
            </div>
            {!assignment && <>
              <label>{copy.guideTranslations}
                <select value={languageToAdd} onChange={event => setLanguageToAdd(event.target.value)}>
                  <option value="">{copy.addLanguage}</option>
                  {LANGUAGES.filter(({ code }) => code !== guide.language && !translationLanguages.includes(code)).map(({ code, label }) =>
                    <option key={code} value={code}>{label}</option>)}
                </select>
              </label>
              <div className="explore-actions">
                <button type="button" disabled={toolbarBusy || !languageToAdd || languageToAdd === guide.language
                  || translationLanguages.includes(languageToAdd)} onClick={() => {
                  setPlannedLanguages(current => [...current, languageToAdd]);
                  setLanguageToAdd("");
                }}>{copy.addLanguage}</button>
              </div>
              {translationLanguages.map(code => <details className="explore-translation-details" key={code}>
                <summary>{guideLanguage(code)?.label ?? code}</summary>
                <div className="explore-language-form">
                  <label>{copy.translatedTitle}
                    <input dir="auto" maxLength={HEADING_FIELDS.title} value={guide.translations?.[code]?.title ?? ""}
                      onChange={event => updateTranslatedHeading(code, { title: event.target.value })} />
                  </label>
                  <label>{copy.translatedIntro}
                    <textarea dir="auto" rows={2} maxLength={HEADING_FIELDS.description} value={guide.translations?.[code]?.description ?? ""}
                      onChange={event => updateTranslatedHeading(code, { description: event.target.value })} />
                  </label>
                  {!guide.translations?.[code] && <button type="button" onClick={() => {
                    setPlannedLanguages(current => current.filter(language => language !== code));
                  }}>{copy.removeLanguage}</button>}
                </div>
              </details>)}
              <button type="button" disabled={toolbarBusy || guide.stops.length > MAX_STOPS - 3} onClick={suggestStops}>{busy ? copy.aiBusy : copy.ai}</button>
            </>}
            </>}
            {(assignment || tab === "posts") && <>
            <h2>{copy.stops}</h2>
            <ol className="explore-stop-list">
              {guide.stops.map((item, index) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === stop.id} disabled={micActive || mediaBusy} onClick={() => setSelected(item.id)}>
                    <span className="explore-number">{index + 1}</span>{item.title.trim() || copy.stop}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" disabled={toolbarBusy || guide.stops.length >= MAX_STOPS} onClick={addStop}>{copy.add}</button>
            </>}
          </section>
          {(assignment || tab === "posts") && <section className="explore-panel">
            <div className="explore-stop-heading">
              <h2>{copy.stop} {stopIndex + 1}</h2>
              <div className="explore-actions">
                <button type="button" disabled={micActive || !stopIndex} onClick={() => moveStop(-1)}>{copy.up}</button>
                <button type="button" disabled={micActive || stopIndex === guide.stops.length - 1} onClick={() => moveStop(1)}>{copy.down}</button>
                <button type="button" disabled={micActive || guide.stops.length === 1} onClick={removeStop}>{copy.remove}</button>
              </div>
            </div>
            {!assignment && <label>{copy.targetLanguage}
              <select value={target} disabled={micActive || mediaBusy} onChange={event => setPostLanguage(event.target.value)}>
                <option value={guide.language}>{guideLanguage(guide.language)?.label ?? guide.language} · {copy.originalPost}</option>
                {translationLanguages.map(code => <option key={code} value={code}>{guideLanguage(code)?.label ?? code}</option>)}
              </select>
            </label>}
            {original && <>
              <label>{copy.stopTitle}<input maxLength={120} value={stop.title} onChange={(event) => updateStop(stop.id, { title: event.target.value })} /></label>
              <label>{copy.text}<textarea maxLength={4000} rows={5} value={stop.text} onChange={(event) => updateStop(stop.id, { text: event.target.value })} /></label>
            </>}
            {!assignment && <GuideLanguages key={JSON.stringify([stop.id, target])} guide={guide} stop={stop} target={target}
              copy={copy} mediaBusy={toolbarBusy} onChange={setGuide} onBusy={setLanguageBusy} />}
            {(showImage || showAudio) && <div className="explore-media">
              {showImage && <div>
                <label className="explore-file">{stop.image ? copy.replaceImage : copy.addImage}
                  <input type="file" accept={IMAGE_TYPES} disabled={mediaBusy || micActive} onChange={(event) => chooseMedia(event, "image")} />
                </label>
                {stop.image && <>
                  <ExploreImage source={stop.image} alt={stop.imageAlt} />
                  {original && <label>{copy.alt}<input maxLength={250} value={stop.imageAlt} onChange={(event) => updateStop(stop.id, { imageAlt: event.target.value })} /></label>}
                  <button type="button" onClick={() => updateStop(stop.id, { image: "", imageAlt: "" })}>{copy.removeMedia}</button>
                </>}
              </div>}
              {showAudio && <div>
                <label>{copy.audio}<input type="file" accept={AUDIO_TYPES} disabled={mediaBusy || micActive} onChange={(event) => chooseMedia(event, "audio")} /></label>
                <ExploreRecorder key={JSON.stringify([stop.id, target])} copy={copy} disabled={busy || mediaBusy || showAssignment}
                  onActive={setMicActive} onRecord={async blob => {
                    if (blob.size > MAX_AUDIO) throw new Error("Recording too large");
                    writeAudio(await readMedia(blob));
                  }} />
                {selectedAudio && <>
                  <ExploreAudio key={target} source={selectedAudio} copy={copy} />
                  <button type="button" disabled={micActive || mediaBusy} onClick={() => writeAudio("")}>{copy.removeMedia}</button>
                </>}
              </div>}
            </div>}
            {original && <>
              <label>{copy.clue}<textarea maxLength={600} rows={2} value={stop.clue} onChange={(event) => updateStop(stop.id, { clue: event.target.value })} /></label>
              {stop.clue && <label>{copy.answer}<input maxLength={300} value={stop.answer} onChange={(event) => updateStop(stop.id, { answer: event.target.value })} /></label>}
            </>}
            <Coordinates key={JSON.stringify([stop.id, stop.point])} point={stop.point} copy={copy} onChange={placeStop} />
            {stop.point && <label>{copy.stopRadius} <output>{stopRadius(stop)} m</output>
              <input type="range" min={MIN_STOP_RADIUS} max={MAX_STOP_RADIUS} value={stopRadius(stop)}
                aria-label={copy.stopRadius} aria-valuetext={String(stopRadius(stop)) + " m"}
                onChange={event => updateStop(stop.id, { radiusMeters: Number(event.target.value) })} />
            </label>}
            <button type="button" onClick={() => setMapOpen((open) => !open)}>{mapOpen ? copy.hideMap : copy.showMap}</button>
            {mapOpen && <GuideMap stops={guide.stops} onPick={placeStop} label={copy.mapLabel} idle={copy.place} unavailable={copy.mapError} highlighted={stop.id} mapCopy={copy} />}
          </section>}
        </fieldset>
        </div>
        </>
      ) : (
        <GuideViewer guide={guide} copy={copy} />
      )}
    </Container>
  );
}
