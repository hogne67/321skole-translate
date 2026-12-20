"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type SetStateAction } from "react";
import { useLocale } from "next-intl";
import { ArrowDown, ArrowUp, Check, Copy, Download, FileUp, HardDrive, FolderOpen, Minus, Plus, Trash2 } from "lucide-react";
import { LANGUAGES } from "@/lib/languages";
import { speechHeaders } from "@/lib/audio/headers.client";
import {
  AUDIO_TYPES, GUIDE_LEVELS, IMAGE_TYPES, MAX_AUDIO, MAX_GUIDE_FILE, MAX_IMAGE, MAX_STOP_IMAGES, MAX_STOP_RADIUS, MAX_STOPS, MIN_STOP_RADIUS, PRIMARY_IMAGE_ID,
  decodeGuide, emptyGuide, emptyStop, encodeGuide, moveGuideStop, orderedStopImages,
  type Guide, type GuideImage, type GuideStop, type Point,
} from "@/lib/explore/guide";
import { stopRadius } from "@/lib/explore/arrival";
import { reconcileRouteLine } from "@/lib/explore/routeMap";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { HEADING_FIELDS, POST_FIELDS, updatePostTranslation, type GuideHeading } from "@/lib/explore/localization";
import type { SavedTour, TourSummary } from "@/lib/explore/cloudTours";
import { saveTour } from "@/lib/explore/cloudTours.client";
import { listLocalDrafts, openLocalDraft, saveLocalDraft, type LocalExploreDraft } from "@/lib/explore/localDrafts.client";
import { normalizeExplorePhoto, normalizeTourCover } from "@/lib/explore/media.client";
import { DEFAULT_EXPLORE_PLAN, readGeneratedStops, validScriptLength, type ExplorePlan } from "@/lib/explore/generation";
import type { ExploreMediaOptions } from "@/lib/explore/media";
import TourHeader from "./TourHeader";
import TourBook from "./TourBook";
import TourSharing from "./TourSharing";
import { tourSharingCopy } from "./tourSharingCopy";
import StopTasks from "./StopTasks";
import { rebusIssue, reconcileRebus } from "@/lib/explore/rebusGame";
import { RebusEditor, RebusStopEditor } from "./RebusEditor";
import { rebusEditorCopy } from "./rebusEditorCopy";
import { answerBookCopy } from "./answerBookCopy";
import StopNavigation from "./StopNavigation";
import { stopTasks, withTasks } from "@/lib/explore/tasks";
import TourStart, { DraftList } from "./TourStart";
import ManuscriptImport from "./ManuscriptImport";
import { manuscriptCopy } from "./manuscriptCopy";
import { applyManuscript, type ImportMode } from "@/lib/explore/manuscriptImport";
import { outdoorCopy } from "./outdoorCopy";
import RouteOverview from "./RouteOverview";
import type { CheckTarget } from "@/lib/explore/routeChecks";
import { DEFAULT_TOUR_TIMING } from "@/lib/explore/tourTimingOptions";
import AudioTiming from "./AudioTiming";
import GuideViewer from "./GuideViewer";
import { GuideStopCard } from "./GuideStopCard";
import ExploreAssignmentForm from "./ExploreAssignmentForm";
import { reconcileReviews, type Reviews } from "@/lib/explore/reviews";
import EditorTabs from "./EditorTabs";
import GuideProduction from "./GuideProduction";
import GuideLanguages from "./GuideLanguages";
import GuideLanguagePicker from "./GuideLanguagePicker";
import GuideRoutePlanning, { routeBrief } from "./GuideRoutePlanning";
import { applyReviewedDraft, type ReviewItem, type RouteReview } from "@/lib/explore/routeManuscript";
import GuideScriptDraft from "./GuideScriptDraft";
import ManuscriptField from "./ManuscriptField";
import { ExploreAudio, ExploreImage } from "./ExploreStopMedia";
import { ExploreImageGallery } from "./ExploreImageGallery";
import { ExploreRecorder } from "./ExploreRecorder";
import StopMapEditor from "./StopMapEditor";
import RouteMapEditor from "./RouteMapEditor";
import MapCoordinates from "./MapCoordinates";
import { exploreCopy } from "./copy";
import { spaceExploreCopy } from "./spaceCopy";
import "./explore.css";
import "./stopTasks.css";

const GuideMap = dynamic(() => import("./GuideMap"), { ssr: false });

function readMedia(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid file"));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function readPhoto(file: File, cover = false) {
  if (file.size < 1 || file.size > MAX_IMAGE || !IMAGE_TYPES.split(",").includes(file.type)) {
    throw new Error("Unsupported image");
  }
  const photo = await (cover ? normalizeTourCover(file) : normalizeExplorePhoto(file));
  if (photo.size < 1 || photo.size > MAX_IMAGE || !IMAGE_TYPES.split(",").includes(photo.type)) {
    throw new Error("Unsupported image");
  }
  return readMedia(photo);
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

export default function GuideWorkshop({ assignment, exampleEdit, draftOwner, initialTour, action }: {
  assignment?: AssignmentMode; exampleEdit?: ExampleEditMode; draftOwner?: string; initialTour?: SavedTour; action?: string;
}) {
  const locale = useLocale();
  const copy = exploreCopy(locale);
  const spaceCopy = spaceExploreCopy(locale);
  const Container = assignment ? "div" : "main";
  const [{ guide, reviews }, setDocument] = useState(() => ({
    guide: initialTour?.guide ?? assignment?.initial ?? exampleEdit?.initial ?? emptyGuide(locale === "pt" ? "pt-BR" : locale),
    reviews: initialTour?.reviews ?? {} as Reviews,
  }));
  const setGuide = useCallback((action: SetStateAction<Guide>) => {
    setDocument(current => {
      const next = typeof action === "function" ? action(current.guide) : action;
      return {
        guide: reconcileRouteLine(current.guide, next.stops !== current.guide.stops ? reconcileRebus(next) : next),
        reviews: next.stops === current.guide.stops ? current.reviews : reconcileReviews(current.guide, next, current.reviews),
      };
    });
  }, []);
  const [selected, setSelected] = useState(guide.stops[0].id);
  const [scope, setScope] = useState<"route" | "post">("route");
  const [routeTab, setRouteTab] = useState<"about" | "stops" | "planning" | "map" | "languages" | "translations" | "ending" | "sharing">(initialTour && action === "map" ? "map" : "about");
  const unfinishedRebus = Boolean(rebusIssue(guide));
  const [postTab, setPostTab] = useState<"script" | "translations" | "images" | "map" | "tasks">("script");
  const [previewingStop, setPreviewingStop] = useState(false);
  const [plannedLanguages, setPlannedLanguages] = useState(() => initialTour?.languages ?? Object.keys(guide.translations ?? {}));
  const [plan, setPlan] = useState(initialTour?.plan ?? DEFAULT_EXPLORE_PLAN);
  const [routeReview, setRouteReview] = useState<RouteReview | null>(null);
  const [generationError, setGenerationError] = useState<{ scope: string; text: string } | null>(null);
  const [postLanguage, setPostLanguage] = useState("");
  const [accountTour, setAccountTour] = useState<TourSummary | null>(initialTour?.summary ?? null);
  const [draft, setDraft] = useState<LocalExploreDraft | null>(null);
  const [drafts, setDrafts] = useState<LocalExploreDraft[] | null>(null);
  const [draftBusy, setDraftBusy] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({ guide, languages: plannedLanguages, plan, reviews }));
  const [starting, setStarting] = useState(Boolean(draftOwner && !initialTour));
  const [manuscriptMode, setManuscriptMode] = useState<ImportMode | null>(null);
  const importCopy = manuscriptCopy(locale);
  const importField = useRef<HTMLInputElement>(null);
  const [bookOpen, setBookOpen] = useState<"book" | "posterQr" | null>(initialTour && action === "book" ? "book" : null);
  const [readingLanguage, setReadingLanguage] = useState(guide.language);
  const [checksOpen, setChecksOpen] = useState(false);
  const [checkedWaypoint, setCheckedWaypoint] = useState<string>();
  const editorRef = useRef<HTMLFieldSetElement>(null);
  const [editing, setEditing] = useState(!initialTour || action !== "preview");
  const [mapOpen, setMapOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingExample, setSavingExample] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [languageBusy, setLanguageBusy] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [showAssignment, setShowAssignment] = useState(Boolean(initialTour && action === "share"));
  const [assignmentLink, setAssignmentLink] = useState<{ href: string; existing: boolean } | null>(null);
  const assignmentTrigger = useRef<HTMLButtonElement>(null);
  const draftGeneration = useRef(0);
  const stopIndex = Math.max(0, guide.stops.findIndex(({ id }) => id === selected));
  const stop = guide.stops[stopIndex];
  const showImage = !assignment || assignment.media?.image;
  const showAudio = !assignment || assignment.media?.audio;
  const translationLanguages = plannedLanguages.filter(code => code !== guide.language);
  const [coverSelection, setCoverSelection] = useState("");
  const coverLanguage = translationLanguages.includes(coverSelection) ? coverSelection : translationLanguages[0] ?? "";
  const target = translationLanguages.includes(postLanguage) ? postLanguage : guide.language;
  const original = target === guide.language;
  const selectedContent = original ? stop : stop.translations?.[target];
  const translationTarget = original ? translationLanguages[0] ?? guide.language : target;
  const previewLanguage = postTab === "script" ? guide.language : postTab === "translations" ? translationTarget : target;
  const toolbarBusy = busy || mediaBusy || micActive || languageBusy || draftBusy || savingExample;
  const sharingOwner = !assignment && !exampleEdit ? draftOwner : undefined;
  const dirty = Boolean(draftOwner && (savedSnapshot.guide !== guide || savedSnapshot.languages !== plannedLanguages || savedSnapshot.plan !== plan || savedSnapshot.reviews !== reviews));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const languageOptions = LANGUAGES.some(({ code }) => code === guide.language)
    ? LANGUAGES : [{ code: guide.language, label: guide.language }, ...LANGUAGES];

  function updateGuide(patch: Partial<Guide>) {
    if (patch.title !== undefined || patch.language !== undefined || patch.level !== undefined) {
      setRouteReview(null);
      setGenerationError(null);
    }
    setGuide((current) => ({ ...current, ...patch }));
  }

  const updateStop = useCallback((id: string, patch: Partial<GuideStop>) => {
    setGuide((current) => ({ ...current, stops: current.stops.map((item) => {
      if (item.id !== id) return item;
      const clearAudio = item.generatedAudio && patch.text !== undefined && patch.text !== item.text;
      return { ...item, ...(clearAudio ? { audio: "", generatedAudio: undefined } : {}), ...patch };
    }) }));
  }, [setGuide]);

  function updateTranslatedHeading(language: string, patch: Partial<GuideHeading>) {
    setGuide(current => ({ ...current, translations: {
      ...current.translations,
      [language]: { ...(current.translations?.[language] ?? { title: "", description: "" }), ...patch },
    } }));
  }

  function writeAudio(audio: string, language = target) {
    const patch = { audio, generatedAudio: undefined };
    if (language === guide.language) updateStop(stop.id, patch);
    else setGuide(current => updatePostTranslation(current, stop.id, language, patch));
  }

  function rememberTour(summary: TourSummary | null) {
    setAccountTour(summary);
    if (!draftOwner) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("action");
    if (summary) url.searchParams.set("tour", summary.id);
    else url.searchParams.delete("tour");
    window.history.replaceState(null, "", url);
  }

  function replaceWorkingGuide(next: Guide, languages = Object.keys(next.translations ?? {}),
    openedDraft: LocalExploreDraft | null = null, nextPlan = DEFAULT_EXPLORE_PLAN, nextReviews: Reviews = {}) {
    draftGeneration.current++;
    setStarting(false);
    setShowAssignment(false);
    setDocument({ guide: next, reviews: nextReviews });
    setPlannedLanguages(languages);
    setPostLanguage("");
    setDraft(openedDraft);
    setReadingLanguage(next.language);
    setChecksOpen(false);
    setCheckedWaypoint(undefined);
    rememberTour(null);
    setPlan(nextPlan);
    setRouteReview(null);
    setGenerationError(null);
    setSavedSnapshot({ guide: next, languages, plan: nextPlan, reviews: nextReviews });
    setSelected(next.stops[0].id);
    setScope("route");
    setRouteTab("about");
    setPostTab("script");
    setEditing(true);
    setPreviewingStop(false);
    setMapOpen(false);
    setDrafts(null);
    setAssignmentLink(null);
  }

  async function persistDraft(destination: "account" | "local", asCopy = false) {
    if (!draftOwner || toolbarBusy) return;
    setDraftBusy(true);
    setMessage(destination === "account" ? ui.saving : "");
    try {
      const next = asCopy ? {
        ...guide, title: (outdoorCopy(locale).copy + " " + (guide.title.trim() || copy.untitled)).slice(0, HEADING_FIELDS.title),
      } : guide;
      const document = { guide: next, languages: plannedLanguages, plan, reviews };
      if (destination === "account") {
        rememberTour(await saveTour(draftOwner, document, asCopy ? null : accountTour));
        setDraft(null);
      } else {
        setDraft(await saveLocalDraft(draftOwner, next, plannedLanguages, asCopy ? null : draft, plan, reviews));
        rememberTour(null);
      }
      if (asCopy) {
        setDocument({ guide: next, reviews });
        setAssignmentLink(null);
        setRouteReview(null);
      }
      setSavedSnapshot(document);
      setDrafts(null);
      setMessage(destination === "account" ? ui.stored : copy.draftSaved);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      if (destination === "account") {
        setMessage(reason === "conflict" ? ui.conflict : reason === "too_large" ? ui.tooLarge : ui.saveFailed);
      } else {
        setMessage(reason === "draft_conflict" ? copy.draftConflict : copy.draftError);
      }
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
      replaceWorkingGuide(opened.guide, opened.languages, opened.draft, opened.plan, opened.reviews);
      setMessage(copy.draftOpened);
    } catch {
      setMessage(copy.draftError);
    } finally {
      setDraftBusy(false);
    }
  }

  const setStopPoint = useCallback((id: string, point: Point | null) => {
    updateStop(id, point ? { point } : { point, arrivalPolygon: undefined });
  }, [updateStop]);

  const placeStop = useCallback((point: Point | null) => setStopPoint(stop.id, point), [setStopPoint, stop.id]);

  function addStop(inPlan = false) {
    const next = emptyStop(crypto.randomUUID());
    setGuide((current) => current.stops.length < MAX_STOPS ? { ...current, stops: [...current.stops, next] } : current);
    setSelected(next.id);
    if (inPlan) return;
    setPreviewingStop(false);
    setScope("post");
    setPostTab("script");
  }

  function moveStop(stopId: string, destination: number) {
    if (routeReview?.items.length && routeReview.key === routeBrief(guide, plan).key) {
      if (!window.confirm(copy.discardDraftsOnMove)) return false;
      setRouteReview(null);
    }
    setGuide(current => moveGuideStop(current, stopId, destination));
    return true;
  }

  function openRoute() {
    setPreviewingStop(false);
    setScope("route");
  }

  function openStop(stopId: string) {
    setSelected(stopId);
    setPreviewingStop(false);
    setScope("post");
  }

  function openCheck(target: CheckTarget) {
    if (target.id !== undefined) {
      openStop(target.id);
      setPostLanguage(target.language);
      setPostTab(target.tab);
    } else {
      if (target.tab === "translations") setCoverSelection(target.language);
      setCheckedWaypoint(target.tab === "map" ? target.waypointId : undefined);
      setRouteTab(target.tab);
    }
    requestAnimationFrame(() => {
      const tab = editorRef.current?.querySelector<HTMLElement>(".explore-work-area [role=tab][aria-selected=true]");
      tab?.focus({ preventScroll: true });
      tab?.scrollIntoView({ block: "center" });
    });
  }

  function removeStop(stopId: string) {
    const index = guide.stops.findIndex(({ id }) => id === stopId);
    if (index < 0 || guide.stops.length < 2 || (!assignment && !window.confirm(copy.confirmRemoveStop))) return;
    if (plan.stopFacts && Object.hasOwn(plan.stopFacts, stopId)) {
      const facts = { ...plan.stopFacts };
      delete facts[stopId];
      updatePlan({ stopFacts: facts });
    }
    if (stopId === stop.id) setSelected(guide.stops[index === 0 ? 1 : index - 1].id);
    const stops = guide.stops.filter(({ id }) => id !== stopId);
    const translations = Object.fromEntries(Object.entries(guide.translations ?? {})
      .filter(([language, heading]) => heading.title.trim() || heading.description.trim()
        || stops.some(item => item.translations?.[language] || item.tasks?.some(task => task.translations?.[language]))));
    updateGuide({ stops, translations: Object.keys(translations).length ? translations : undefined });
  }

  async function chooseMedia(event: ChangeEvent<HTMLInputElement>, kind: "image" | "audio", language = target) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const currentDraft = draftGeneration.current;
    setMediaBusy(true);
    setMessage("");
    try {
      if (kind === "audio" && (file.size < 1 || file.size > MAX_AUDIO || !AUDIO_TYPES.split(",").includes(file.type))) {
        throw new Error("Unsupported file");
      }
      const source = await (kind === "image" ? readPhoto(file) : readMedia(file));
      if (currentDraft === draftGeneration.current) {
        if (kind === "image") updateStop(stop.id, { image: source });
        else writeAudio(source, language);
      }
    } catch {
      setMessage(copy.fileError);
    } finally {
      setMediaBusy(false);
    }
  }

  async function choosePhotos(files: File[], replaceId?: string) {
    const gallery = [...(stop.gallery ?? [])];
    const remaining = replaceId ? 1 : MAX_STOP_IMAGES - gallery.length - Number(Boolean(stop.image));
    if (toolbarBusy || !files.length) return {};
    if (files.length > remaining) return { error: copy.imageLimit };

    const currentDraft = draftGeneration.current;
    let selected: string | undefined;
    let error: string | undefined;
    let primary = stop.image;
    setMediaBusy(true);
    try {
      for (const file of files) {
        try {
          const source = await readPhoto(file);
          if (replaceId === PRIMARY_IMAGE_ID || (!replaceId && !primary && !gallery.length)) {
            primary = source;
            selected ??= PRIMARY_IMAGE_ID;
          } else if (replaceId) {
            const index = gallery.findIndex(image => image.id === replaceId);
            if (index < 0) return {};
            gallery[index] = { ...gallery[index], source };
            selected = replaceId;
          } else {
            const id = crypto.randomUUID();
            gallery.push({ id, source, alt: "" });
            selected ??= id;
          }
        } catch {
          error = copy.imageUploadError;
        }
      }
      if (selected && currentDraft === draftGeneration.current) {
        updateStop(stop.id, { image: primary, gallery: gallery.length ? gallery : undefined });
      }
      return { selected, error };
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
      link.download = "tur.json";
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
    if (unfinishedRebus) { openEnding(); return; }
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

  async function requestSuggestions(task: { mode: "stop"; stopTitle: string; focus: string; stopLocation: string }) {
    if (toolbarBusy || assignment || showAssignment) return null;
    const scope = `post:${stop.id}`;
    setBusy(true);
    setMessage("");
    setGenerationError(null);
    const currentDraft = draftGeneration.current;
    try {
      const response = await fetch("/api/explore/draft", {
        method: "POST",
        headers: await speechHeaders(),
        body: JSON.stringify({
          ...task, topic: guide.title, language: guide.language, level: guide.level,
          place: plan.place, categories: plan.categories, notes: plan.notes,
          words: validScriptLength(plan.words) ? plan.words : DEFAULT_EXPLORE_PLAN.words,
        }),
      });
      if (!response.ok) {
        setGenerationError({ scope, text: response.status === 429 ? copy.languageQuota : copy.aiError });
        return null;
      }
      const body: unknown = await response.json();
      const result = readGeneratedStops(body, 1);
      if (!result) throw new Error("Invalid suggestions");
      return currentDraft === draftGeneration.current ? result : null;
    } catch {
      setGenerationError({ scope, text: copy.aiError });
      return null;
    } finally {
      setBusy(false);
    }
  }

  function updatePlan(patch: Partial<ExplorePlan>) {
    setPlan(current => ({ ...current, ...patch }));
    setRouteReview(null);
    setGenerationError(null);
  }

  function applyRouteDrafts(items: ReviewItem[]) {
    const drafts = new Map(items.map(item => [item.id, item]));
    const next = { ...guide, stops: guide.stops.map(stop => {
      const item = drafts.get(stop.id);
      return item ? applyReviewedDraft(stop, item) : stop;
    }) };
    if (new Blob([JSON.stringify(next)]).size > MAX_GUIDE_FILE) {
      setMessage(spaceCopy.fileTooLarge);
      return;
    }
    setGuide(next);
    setRouteReview(null);
    setMessage(copy.draftsApplied);
  }

  const originalLanguage = <label>{assignment ? copy.language : copy.originalLanguage}
    <select className="tour-language-name" aria-label={assignment ? copy.language : copy.originalLanguage} disabled={busy || Boolean(Object.keys(guide.translations ?? {}).length)} value={guide.language}
      onChange={event => updateGuide({
        language: event.target.value,
        stops: guide.stops.map(item => item.generatedAudio ? { ...item, audio: "", generatedAudio: undefined } : item),
      })}>
      {languageOptions.map(({ code }) => <option key={code} value={code}>{tourLanguageName(code)}</option>)}
    </select>
  </label>;

  const coverFields = <>
    <label>{copy.title}<input disabled={busy} maxLength={HEADING_FIELDS.title} value={guide.title} onChange={event => updateGuide({ title: event.target.value })} /></label>
    <ManuscriptField label={copy.description} lang={guide.language} maxLength={HEADING_FIELDS.description}
      rows={3} value={guide.description} onChange={event => updateGuide({ description: event.target.value })} />
  </>;

  const studentDetails = <>
    {coverFields}
    <div className="explore-coordinates">
      {originalLanguage}
      <label>{copy.level}<select disabled={busy} value={guide.level} onChange={event => updateGuide({ level: GUIDE_LEVELS[event.target.selectedIndex] })}>
        {GUIDE_LEVELS.map(level => <option key={level}>{level}</option>)}
      </select></label>
    </div>
  </>;

  function languagePicker(label: string) {
    return <label>{label}
      <select className="tour-language-name" aria-label={label} value={target} disabled={micActive || mediaBusy} onChange={event => setPostLanguage(event.target.value)}>
        <option value={guide.language}>{tourLanguageName(guide.language)} · {copy.originalPost}</option>
        {translationLanguages.map(code => <option key={code} value={code}>{tourLanguageName(code)}</option>)}
      </select>
    </label>;
  }

  function openEnding() {
    setShowAssignment(false);
    setEditing(true);
    openRoute();
    setRouteTab("ending");
  }

  async function chooseCover(file: File, ending = false) {
    if (toolbarBusy) return;
    const currentDraft = draftGeneration.current;
    setMediaBusy(true);
    setMessage("");
    try {
      const coverImage = await readPhoto(file, true);
      if (draftGeneration.current !== currentDraft) return;
      const patch = ending && guide.rebus ? { rebus: { ...guide.rebus, image: coverImage } } : { coverImage };
      if (new Blob([JSON.stringify({ ...guide, ...patch })]).size > MAX_GUIDE_FILE) {
        setMessage(spaceCopy.fileTooLarge);
        return;
      }
      updateGuide(patch);
    } catch {
      setMessage(copy.imageUploadError);
    } finally {
      setMediaBusy(false);
    }
  }

  const routeTranslations = <>
    <GuideLanguagePicker copy={copy} source={guide.language} selected={translationLanguages} disabled={toolbarBusy}
      hasSavedTranslations={Boolean(Object.keys(guide.translations ?? {}).length)}
      onToggle={code => setPlannedLanguages(current => current.includes(code)
        ? current.filter(language => language !== code) : [...current, code])} />
    {translationLanguages.length > 0 && <div className="explore-cover-choices" role="group" aria-label={copy.selectedLanguages}>
      {translationLanguages.map(code => <button type="button" className="tour-language-name" key={code}
        aria-pressed={code === coverLanguage} onClick={() => setCoverSelection(code)} disabled={toolbarBusy}>{tourLanguageName(code)}</button>)}
    </div>}
    <GuideLanguages guide={guide} stop={stop} target={coverLanguage} scope="cover" copy={copy}
      mediaBusy={toolbarBusy} languages={translationLanguages} onChange={setGuide} onBusy={setLanguageBusy}>
      {coverLanguage && <div className="explore-language-form" key={coverLanguage} lang={coverLanguage}>
        <label>{copy.translatedTitle}
          <input dir="auto" maxLength={HEADING_FIELDS.title} value={guide.translations?.[coverLanguage]?.title ?? ""}
            onChange={event => updateTranslatedHeading(coverLanguage, { title: event.target.value })} />
        </label>
        <ManuscriptField label={copy.translatedIntro} lang={coverLanguage} rows={3} maxLength={HEADING_FIELDS.description}
          value={guide.translations?.[coverLanguage]?.description ?? ""}
          onChange={event => updateTranslatedHeading(coverLanguage, { description: event.target.value })} />
      </div>}
    </GuideLanguages>
  </>;

  function stopActions(item: GuideStop, index: number) {
    const actions = [
      { label: copy.up, Icon: ArrowUp, disabled: index === 0, run: () => moveStop(item.id, index - 1) },
      { label: copy.down, Icon: ArrowDown, disabled: index === guide.stops.length - 1, run: () => moveStop(item.id, index + 1) },
      { label: copy.remove, Icon: Trash2, disabled: guide.stops.length === 1, run: () => removeStop(item.id) },
    ];
    return <div className={assignment ? "explore-actions" : "explore-stop-tools"}>
      {actions.map(({ label, Icon, disabled, run }) => <button key={label} type="button" disabled={toolbarBusy || disabled}
        aria-label={label} title={!assignment ? label : undefined} onClick={run}>
        {assignment ? label : <Icon size={16} aria-hidden="true" />}
      </button>)}
    </div>;
  }

  const stopNavigation = <>
    <StopNavigation stops={guide.stops} activeId={assignment || scope === "post" ? stop.id : undefined}
      disabled={toolbarBusy} onOpen={openStop} onMove={assignment ? undefined : moveStop} copy={copy} />
    <button type="button" disabled={toolbarBusy || guide.stops.length >= MAX_STOPS} onClick={() => addStop()}>{copy.add}</button>
  </>;

  const stopOverview = <>
    {!assignment && <button type="button" disabled={toolbarBusy || guide.stops.length >= MAX_STOPS}
      onClick={() => setManuscriptMode("append")}><FileUp size={16} aria-hidden /> {importCopy.append}</button>}
    {translationLanguages.length > 0 && <div className="explore-overview-language">{languagePicker(copy.overviewLanguage)}</div>}
    <ol className="explore-stop-overview">
      {guide.stops.map((item, index) => {
        const title = item.title.trim() || copy.stop + " " + (index + 1);
        const content = original ? item : item.translations?.[target];
        const languageTab = original ? "script" : "translations";
        const status = [
          [copy.positionTab, Boolean(item.point), "map"],
          [copy.mediaImage, Boolean(item.image || item.gallery?.length), "images"],
          [copy.scriptStatus, Boolean(content?.text.trim()), languageTab],
          [copy.audio, Boolean(content?.audio), languageTab],
        ] as const;
        return <li key={item.id} aria-label={title}>
          <button type="button" className="explore-stop-link" title={title} disabled={toolbarBusy} onClick={() => openStop(item.id)}>
            <span className="explore-number" aria-hidden="true">{index + 1}</span>
            <span className="explore-stop-name">{title}</span>
          </button>
          {stopActions(item, index)}
          <ul className="explore-stop-readiness">
            {status.map(([label, ready, tab]) => <li key={label} data-ready={ready}>
              <button type="button" className="explore-status-link" disabled={toolbarBusy}
                aria-label={label + " · " + (ready ? copy.ready : copy.missing)}
                onClick={() => { openStop(item.id); setPostTab(tab); }}>
                {ready ? <Check size={13} aria-hidden="true" /> : <Minus size={13} aria-hidden="true" />}{label}
              </button>
            </li>)}
          </ul>
        </li>;
      })}
    </ol>
  </>;

  const originalScript = <>
    <label>{copy.stopTitle}<input maxLength={120} value={stop.title} onChange={event => updateStop(stop.id, { title: event.target.value })} /></label>
    <ManuscriptField script audio={stop.audio} label={copy.text} lang={guide.language} maxLength={POST_FIELDS.text}
      rows={5} value={stop.text} onChange={event => updateStop(stop.id, { text: event.target.value })} />
  </>;

  const originalClue = <>
    <label>{copy.clue}<textarea maxLength={600} rows={2} value={stop.clue} onChange={event => updateStop(stop.id, { clue: event.target.value })} /></label>
    {stop.clue && <label>{copy.answer}<input maxLength={300} value={stop.answer} onChange={event => updateStop(stop.id, { answer: event.target.value })} /></label>}
  </>;

  const taskEditor = <StopTasks key={stop.id} tasks={stopTasks(stop)} number={stopIndex + 1}
    translation={original ? undefined : target}
    onChange={tasks => setGuide(current => ({
      ...current,
      ...(!original && !current.translations?.[target] && {
        translations: { ...current.translations, [target]: { title: "", description: "" } },
      }),
      stops: current.stops.map(item => item.id === stop.id ? withTasks(item, tasks) : item),
    }))}>
    {translationLanguages.length > 0 && languagePicker(copy.taskLanguage)}
  </StopTasks>;

  const studentImage = showImage && <div className="explore-stop-media">
    <label className="explore-file">{stop.image ? copy.replaceImage : copy.addImage}
      <input type="file" accept={IMAGE_TYPES} disabled={mediaBusy || micActive} onChange={event => chooseMedia(event, "image")} />
    </label>
    <small>{copy.imageFormats}</small>
    {stop.image && <>
      <ExploreImage source={stop.image} alt={stop.imageAlt} />
      <label>{copy.alt}<input maxLength={POST_FIELDS.imageAlt} value={stop.imageAlt}
        onChange={event => updateStop(stop.id, { imageAlt: event.target.value })} /></label>
      <button type="button" disabled={toolbarBusy} onClick={() => updateStop(stop.id, { image: "", imageAlt: "" })}>{copy.removeMedia}</button>
    </>}
  </div>;

  const photos = orderedStopImages(stop, original ? stop.imageAlt : selectedContent?.imageAlt ?? "");

  function updatePhotoOrder(images: GuideImage[]) {
    const primaryIndex = images.findIndex(image => image.id === PRIMARY_IMAGE_ID);
    const gallery = images.filter(image => image.id !== PRIMARY_IMAGE_ID);
    updateStop(stop.id, { gallery: gallery.length ? gallery : undefined, imagePosition: primaryIndex > 0 ? primaryIndex : undefined });
  }

  function movePhoto(id: string, destination: number) {
    const origin = photos.findIndex(image => image.id === id);
    if (origin < 0 || origin === destination || destination < 0 || destination >= photos.length) return;
    const next = photos.slice();
    const [moved] = next.splice(origin, 1);
    next.splice(destination, 0, moved);
    updatePhotoOrder(next);
  }

  function editPhotoDescription(id: string, alt: string) {
    if (id !== PRIMARY_IMAGE_ID) {
      updateStop(stop.id, { gallery: stop.gallery?.map(image => image.id === id ? { ...image, alt } : image) });
    } else if (original) {
      updateStop(stop.id, { imageAlt: alt });
    } else {
      setGuide(current => updatePostTranslation(current, stop.id, target, { imageAlt: alt }));
    }
  }

  function removePhoto(id: string) {
    if (id === PRIMARY_IMAGE_ID) {
      const translations = stop.translations && Object.fromEntries(
        Object.entries(stop.translations).map(([language, post]) => [language, { ...post, imageAlt: "" }]),
      );
      updateStop(stop.id, { image: "", imageAlt: "", imagePosition: undefined, translations });
    } else {
      updatePhotoOrder(photos.filter(image => image.id !== id));
    }
  }

  function recorder(language: string) {
    return <ExploreRecorder key={[stop.id, language].join(":")} copy={copy} maxMinutes={assignment ? 1 : 5}
      disabled={busy || mediaBusy || languageBusy || showAssignment}
      onActive={setMicActive} onRecord={async blob => {
        if (blob.size > MAX_AUDIO) throw new Error("Recording too large");
        writeAudio(await readMedia(blob), language);
      }} />;
  }

  const studentAudio = showAudio && <div className="explore-stop-media">
    <label>{copy.audio}<input type="file" accept={AUDIO_TYPES} disabled={mediaBusy || micActive}
      onChange={event => chooseMedia(event, "audio", guide.language)} /></label>
    <small>{copy.audioFormats}</small>
    {recorder(guide.language)}
    {stop.audio && <>
      <ExploreAudio source={stop.audio} copy={copy} />
      <button type="button" disabled={micActive || mediaBusy}
        onClick={() => writeAudio("", guide.language)}>{copy.removeMedia}</button>
    </>}
  </div>;

  function postAudio(language: string, generate: () => void, available: boolean) {
    const content = language === guide.language ? stop : stop.translations?.[language];
    return <section className="explore-post-audio" key={language}>
      <div className="explore-post-audio-heading">
        <h3>{copy.audio}</h3>
        <div className="explore-actions">
          <label className="explore-file" data-disabled={toolbarBusy || showAssignment}>{copy.uploadAudio}
            <input type="file" accept={AUDIO_TYPES} disabled={toolbarBusy || showAssignment}
              onChange={event => chooseMedia(event, "audio", language)} />
          </label>
          <button type="button" disabled={toolbarBusy || !available || showAssignment} onClick={generate}>{copy.generateAudio}</button>
        </div>
      </div>
      {content?.audio && <ExploreAudio source={content.audio} copy={copy} />}
      <details className="explore-recording-options">
        <summary onClick={event => { if (micActive) event.preventDefault(); }}>{copy.audioOptions}</summary>
        <div className="explore-audio-option-panel">
          {recorder(language)}
          {content?.audio && <button type="button" disabled={toolbarBusy || showAssignment}
            onClick={() => writeAudio("", language)}>{copy.removeAudio}</button>}
          <small>{copy.audioFormats}</small>
        </div>
      </details>
    </section>;
  }

  const postLanguages = (scope: "script" | "translations") =>
    <GuideLanguages key={`${stop.id}:${scope}`} guide={guide} stop={stop}
      target={scope === "script" ? guide.language : translationTarget} scope={scope} copy={copy}
      languages={scope === "translations" ? translationLanguages : undefined}
      mediaBusy={toolbarBusy} onChange={setGuide} onBusy={setLanguageBusy} renderAudio={postAudio}
      onSelect={setPostLanguage} onOpenLanguages={() => { setScope("route"); setRouteTab("translations"); }}>
      {scope === "script" && <>
        <GuideScriptDraft key={stop.id} copy={copy}
          focus={plan.stopFacts && Object.hasOwn(plan.stopFacts, stop.id) ? plan.stopFacts[stop.id] : ""}
          onFocus={facts => updatePlan({ stopFacts: { ...plan.stopFacts, [stop.id]: facts } })} titled={Boolean(stop.title.trim())}
          busy={toolbarBusy || showAssignment} generating={busy}
          wordCount={validScriptLength(plan.words) ? plan.words : DEFAULT_EXPLORE_PLAN.words}
          place={plan.place} level={guide.level} categories={plan.categories}
          error={generationError?.scope === `post:${stop.id}` ? generationError.text : ""}
          onGenerate={async (focus, stopLocation) =>
            (await requestSuggestions({ mode: "stop", stopTitle: stop.title, focus, stopLocation }))?.[0].text ?? null}
          onApply={text => updateStop(stop.id, { text })} />
        {originalScript}
      </>}
    </GuideLanguages>;

  const map = <>
    {assignment ? <>
      <MapCoordinates key={JSON.stringify([stop.id, stop.point])} point={stop.point} copy={copy} onChange={placeStop} />
      {stop.point && !stop.arrivalPolygon && <label>{copy.stopRadius} <output>{stopRadius(stop)} m</output>
        <input type="range" min={MIN_STOP_RADIUS} max={MAX_STOP_RADIUS} value={stopRadius(stop)}
          aria-label={copy.stopRadius} aria-valuetext={String(stopRadius(stop)) + " m"}
          onChange={event => updateStop(stop.id, { radiusMeters: Number(event.target.value) })} />
      </label>}
      <button type="button" onClick={() => setMapOpen(open => !open)}>{mapOpen ? copy.hideMap : copy.showMap}</button>
      {mapOpen && <GuideMap stops={guide.stops} onPick={placeStop} label={copy.mapLabel}
        idle={copy.place} unavailable={copy.mapError} highlighted={stop.id} mapCopy={copy} />}
    </> : <StopMapEditor key={stop.id} stop={stop} stops={guide.stops} waypoints={guide.waypoints} copy={copy}
      showRouteLine={guide.showRouteLine} walkingRoute={guide.walkingRoute} placeStop={placeStop}
      changeRadius={radiusMeters => updateStop(stop.id, { radiusMeters })}
      changePolygon={arrivalPolygon => updateStop(stop.id, { arrivalPolygon, point: stop.point ?? arrivalPolygon?.[0] ?? null })} />}
  </>;

  const ui = outdoorCopy(locale);
  function newTour() {
    if (toolbarBusy || (dirty && !window.confirm(copy.unsavedDraft))) return;
    replaceWorkingGuide(emptyGuide(locale === "pt" ? "pt-BR" : locale));
    setMessage("");
    setStarting(true);
  }
  function togglePreview() {
    setPreviewingStop(false);
    setEditing(!editing);
  }
  const openFile = <>
    <button type="button" disabled={toolbarBusy || showAssignment} onClick={() => importField.current?.click()}>
      <FileUp size={17} aria-hidden />{copy.open}
    </button>
    <input hidden ref={importField} type="file" accept=".json,application/json" disabled={toolbarBusy} onChange={openGuide} />
  </>;
  if (draftOwner && bookOpen) return (
    <TourBook guide={guide} language={readingLanguage} onLanguage={setReadingLanguage} timing={plan.timing}
      sharing={sharingOwner ? {
        uid: sharingOwner, tour: accountTour, dirty, initialPosterQr: bookOpen === "posterQr",
        open: () => {
          setBookOpen(null);
          if (action === "book") rememberTour(accountTour);
          setEditing(true);
          setScope("route");
          setRouteTab("sharing");
        },
      } : undefined}
      onBack={() => {
        setBookOpen(null);
        if (action === "book") rememberTour(accountTour);
      }} />
  );

  const manuscriptDialog = !assignment && manuscriptMode && <ManuscriptImport mode={manuscriptMode}
    capacity={manuscriptMode === "new" ? MAX_STOPS : MAX_STOPS - guide.stops.length}
    onClose={() => setManuscriptMode(null)} onApply={draft => {
      const next = applyManuscript(guide, manuscriptMode, draft);
      setGuide(next);
      setSelected(next.stops[manuscriptMode === "new" ? 0 : guide.stops.length].id);
      setScope("route");
      setRouteTab("stops");
      setStarting(false);
      setDrafts(null);
      setRouteReview(null);
      setMessage(manuscriptMode === "new" ? importCopy.createDone : importCopy.addDone);
      setManuscriptMode(null);
    }} />;

  if (draftOwner && starting) return (<>
    <TourStart owner={draftOwner} drafts={drafts} busy={toolbarBusy} onOpen={restoreDraft} onToggle={toggleDrafts}
      onImport={() => setManuscriptMode("new")}
      onStart={planning => {
        setDrafts(null);
        setStarting(false);
        setRouteTab(planning ? "planning" : "about");
        setMessage("");
      }}>
      {openFile}
      {message && <p role="alert">{message}</p>}
    </TourStart>
    {manuscriptDialog}
  </>);

  return (
    <Container className={assignment ? "explore-workshop" : "explore"}>
      {manuscriptDialog}
      {draftOwner ? <TourHeader title={guide.title.trim()} stops={guide.stops.length} languages={1 + translationLanguages.length}
        dirty={dirty} account={Boolean(accountTour)} saved={accountTour?.updatedAt ?? draft?.updatedAt} editing={editing} busy={toolbarBusy || showAssignment} sharing={showAssignment}
        onNew={newTour} onPreview={togglePreview} onBook={() => setBookOpen("book")} onSave={() => persistDraft("account")} shareRef={assignmentTrigger}
        onShare={() => { setDrafts(null); setShowAssignment(true); }}>
        <button type="button" disabled={toolbarBusy || showAssignment} onClick={newTour}><Plus size={17} aria-hidden />{ui.new}</button>
        <button type="button" disabled={toolbarBusy || showAssignment} onClick={() => persistDraft("local")}>
          <HardDrive size={17} aria-hidden />{ui.saveLocal}
        </button>
        <button type="button" disabled={toolbarBusy || showAssignment} onClick={toggleDrafts} aria-expanded={Boolean(drafts)}>
          <FolderOpen size={17} aria-hidden />{drafts ? copy.closeDrafts : ui.openLocal}
        </button>
        <button type="button" disabled={toolbarBusy || showAssignment} onClick={() => persistDraft(accountTour ? "account" : "local", true)}>
          <Copy size={17} aria-hidden />{ui.saveCopy}
        </button>
        {openFile}
        <button type="button" disabled={toolbarBusy || showAssignment} onClick={downloadGuide}><Download size={17} aria-hidden />{copy.save}</button>
      </TourHeader> : <>
        <header className="explore-header explore-no-print">
          <div>
            {assignment ? <h2 className="text-xl font-bold">{copy.edit}</h2> : <h1>{spaceCopy.editExample}</h1>}
            <p>{exampleEdit?.activityTitle ?? assignment?.hint ?? copy.intro}</p>
          </div>
          <div className="explore-actions">
            <button type="button" disabled={toolbarBusy} aria-pressed={editing} onClick={() => setEditing(true)}>{copy.edit}</button>
            <button type="button" aria-pressed={!editing} disabled={toolbarBusy} onClick={() => { setPreviewingStop(false); setEditing(false); }}>{copy.view}</button>
          </div>
        </header>
        <div className="explore-toolbar explore-no-print">
          <div className="explore-actions">
            {assignment && <>
              <button type="button" disabled={busy || mediaBusy || micActive} onClick={() => persistAssignment("save")}>{assignment.saveLabel}</button>
              <button type="button" disabled={busy || mediaBusy || micActive} onClick={() => persistAssignment("submit")}>{assignment.submitLabel}</button>
            </>}
            {exampleEdit && <>
              {!savingExample && !micActive && <Link className="explore-file" href={exampleEdit.backHref}>{spaceCopy.backTask}</Link>}
              <button type="button" disabled={busy || mediaBusy || languageBusy || savingExample || micActive} onClick={saveExample}>
                {savingExample ? spaceCopy.savingExample : spaceCopy.saveExample}
              </button>
            </>}
          </div>
        </div>
      </>}
      <p className="explore-status explore-no-print" role="status">{dirty && message === ui.stored ? "" : message}</p>
      {editing && !assignment && guide.walkingRoute?.length === 0 && (scope !== "route" || (routeTab !== "map" && routeTab !== "about")) &&
        <button type="button" className="explore-no-print" disabled={toolbarBusy} onClick={() => {
          openRoute();
          setRouteTab("map");
        }}>{copy.walkingRefresh}</button>}
      {drafts && <div className="explore-no-print explore-drafts">
        <button type="button" disabled={toolbarBusy} onClick={toggleDrafts}>{copy.closeDrafts}</button>
        <DraftList items={drafts} busy={toolbarBusy} onOpen={restoreDraft} />
      </div>}
      {unfinishedRebus && !assignment && (showAssignment || !editing || routeTab === "sharing" || exampleEdit) &&
        <div className="explore-actions explore-no-print" role="status">
          <p>{answerBookCopy(locale).unfinished}</p>
          <button type="button" disabled={toolbarBusy} onClick={openEnding}>{rebusEditorCopy(locale).open}</button>
          {showAssignment && <button type="button" onClick={() => setShowAssignment(false)}>{spaceCopy.cancel}</button>}
        </div>}
      {!assignment && showAssignment && !unfinishedRebus && <ExploreAssignmentForm guide={guide} ownerUid={draftOwner}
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
        <AudioTiming stops={guide.stops}>
        <fieldset ref={editorRef} className={"explore-editor explore-no-print" + (assignment ? "" : " explore-teacher-editor")} disabled={languageBusy || savingExample || draftBusy || busy}>
          {assignment ? <>
            <section className="explore-panel">
              <h2>{copy.details}</h2>
              {studentDetails}
              <h2>{copy.stops}</h2>
              {stopNavigation}
            </section>
            <section className="explore-panel">
              <div className="explore-stop-heading">
                <h2>{copy.stop} {stopIndex + 1}</h2>
                {stopActions(stop, stopIndex)}
              </div>
              {originalScript}
              {(studentImage || studentAudio) && <div className="explore-media">{studentImage}{studentAudio}</div>}
              {originalClue}
              {map}
            </section>
          </> : <>
            <nav className="explore-panel explore-route-rail" aria-label={copy.routeOverview}>
              <button type="button" className="explore-route-button" aria-pressed={scope === "route"}
                disabled={toolbarBusy} onClick={openRoute}>{copy.routeOverview}</button>
              <select className="explore-route-select" aria-label={copy.routeOverview + " / " + copy.stops}
                disabled={toolbarBusy} value={scope === "route" ? "" : stop.id}
                onChange={event => event.target.value ? openStop(event.target.value) : openRoute()}>
                <option value="">{copy.routeOverview}</option>
                <optgroup label={copy.stops}>
                  {guide.stops.map((item, index) => <option key={item.id} value={item.id}>
                    {index + 1} · {item.title.trim() || copy.stop}
                  </option>)}
                </optgroup>
              </select>
              <h2>{copy.stops}</h2>
              {stopNavigation}
            </nav>
            {scope === "route" ? <section className="explore-panel explore-work-area">
              {!draftOwner && <h2>{guide.title.trim() || copy.untitled}</h2>}
              <EditorTabs label={copy.routeTabs}
                tabs={{ about: copy.guideTab, languages: copy.postLanguageTab, translations: copy.translationsTab,
                  stops: copy.postsTab, planning: copy.planTab, map: copy.positionTab, ending: rebusEditorCopy(locale).tab,
                  sharing: sharingOwner ? tourSharingCopy(locale).tab : null }}
                active={routeTab} onChange={tab => { setCheckedWaypoint(undefined); setRouteTab(tab); }} disabled={toolbarBusy}>
                {routeTab === "ending" ? <RebusEditor guide={guide} onChange={setGuide} disabled={toolbarBusy}
                  onChoose={file => chooseCover(file, true)} onOpenStop={id => { openStop(id); setPostTab("tasks"); }} />
                : routeTab === "sharing" && sharingOwner ? <TourSharing
                  key={JSON.stringify([sharingOwner, accountTour?.id, accountTour?.revision])}
                  uid={sharingOwner} tour={accountTour} dirty={dirty} disabled={toolbarBusy || showAssignment} blockPublish={unfinishedRebus}
                  stops={guide.stops} onPosters={() => setBookOpen("posterQr")}
                  onSave={() => persistDraft("account")} onBusy={setBusy} />
                  : routeTab === "map" ? <RouteMapEditor stops={guide.stops} stop={stop} copy={copy}
                  initialWaypoint={checkedWaypoint} waypoints={guide.waypoints}
                  onWaypoints={waypoints => updateGuide({ waypoints: waypoints.length ? waypoints : undefined })}
                  disabled={toolbarBusy} selectStop={setSelected} placeStop={setStopPoint}
                  openStopMap={id => { openStop(id); setPostTab("map"); }} showRouteLine={Boolean(guide.showRouteLine)}
                  walkingRoute={guide.walkingRoute} onBusy={setBusy}
                  onLineChange={(visible, walkingRoute) => updateGuide({ showRouteLine: visible ? true : undefined, walkingRoute })} />
                  : routeTab === "planning" ? <GuideRoutePlanning plan={plan} guide={guide} copy={copy}
                    review={routeReview} onReview={setRouteReview} onApply={applyRouteDrafts} onBusy={setBusy}
                    busy={toolbarBusy || showAssignment} onPlan={updatePlan} onLevel={level => updateGuide({ level })}
                    onTitle={(id, title) => updateStop(id, { title })} onAdd={() => addStop(true)} /> : routeTab === "about" ? <RouteOverview guide={guide} plan={plan} languages={translationLanguages} copy={copy}
                    selection={readingLanguage} onLanguage={setReadingLanguage} reviews={reviews}
                    checksOpen={checksOpen} onChecksOpen={setChecksOpen} onOpenCheck={openCheck}
                    temporary={!draftOwner} onTiming={timing => setPlan(current => ({ ...current, timing }))}
                    disabled={toolbarBusy} onChoose={chooseCover} onRemove={() => updateGuide({ coverImage: undefined })}
                    onEdit={() => setRouteTab("languages")} onPlan={() => setRouteTab("planning")} onMap={() => setRouteTab("map")} />
                  : routeTab === "languages" ? <>{originalLanguage}{coverFields}</> : routeTab === "stops" ? (
                    <GuideProduction guide={guide} languages={translationLanguages} copy={copy} busy={toolbarBusy || showAssignment}
                      onBusy={setLanguageBusy} onChange={setGuide} reviews={reviews}
                      onReview={next => setDocument(current => ({ ...current, reviews: next }))}
                      onLanguages={() => setRouteTab("translations")}>
                      {stopOverview}
                    </GuideProduction>
                  ) : routeTranslations}
              </EditorTabs>
            </section> : <section className="explore-panel explore-work-area explore-post-work-area">
              <div className="explore-stop-heading">
                <h2>{stop.title.trim() || copy.stop + " " + (stopIndex + 1)}</h2>
                <button type="button" aria-expanded={previewingStop} disabled={toolbarBusy}
                  onClick={() => setPreviewingStop(value => !value)}>
                  {previewingStop ? copy.backToStop : copy.tryStop}
                </button>
              </div>
              {previewingStop ? <section className="explore-single-stop" aria-label={copy.tryStop}>
                <ol className="explore-guide-stops" start={stopIndex + 1}>
                  <GuideStopCard stop={stop} number={stopIndex + 1} language={previewLanguage}
                    originalLanguage={guide.language} copy={copy} />
                </ol>
              </section> : <EditorTabs label={copy.stopTabs}
                tabs={{ script: copy.postLanguageTab, translations: copy.translationsTab, images: copy.imagesTab, map: copy.positionTab, tasks: copy.tasksTab }}
                active={postTab} onChange={setPostTab} disabled={toolbarBusy}>
                {(postTab === "script" || postTab === "translations") && postLanguages(postTab)}
                {postTab === "images" && <ExploreImageGallery key={stop.id} copy={copy} photos={photos}
                  disabled={toolbarBusy} onChoose={choosePhotos} onDescribe={editPhotoDescription} onRemove={removePhoto} onMove={movePhoto}
                  primaryDescriptionLanguage={translationLanguages.length > 0 ? languagePicker(copy.imageLanguage) : undefined} />}
                {postTab === "map" && map}
                {postTab === "tasks" && <>{taskEditor}
                  <RebusStopEditor guide={guide} stop={stop} onChange={setGuide} onOpenEnding={openEnding} />
                </>}
              </EditorTabs>}
            </section>}
          </>}
        </fieldset>
        </AudioTiming>
      ) : (
        <GuideViewer guide={guide} copy={copy} initialLanguage={readingLanguage} onLanguage={setReadingLanguage}
          previewPace={assignment ? undefined : (plan.timing ?? DEFAULT_TOUR_TIMING).walkingKmh} />
      )}
    </Container>
  );
}
