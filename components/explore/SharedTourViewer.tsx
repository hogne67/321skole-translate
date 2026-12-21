"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { ChevronRight, MapPinned } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { loadSharedTour } from "@/lib/explore/sharedTour.client";
import { parseTourFragment } from "@/lib/explore/tourSharing";
import { withVisit } from "@/lib/explore/stopScan";
import { SharedStopTools, type SharedVisits } from "./SharedStopTools";
import type { ExploreAudioControls } from "./ExploreStopMedia";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import { GuideStopCard } from "./GuideStopCard";
import { GuideAnswersProvider } from "./GuideAnswers";
import GuideViewer from "./GuideViewer";
import "./explore.css";
import "./sharedTour.css";

const labels = {
  nb: {
    loading: "Åpner turen …",
    whole: "Vis hele turen",
    missingStop: "Denne posten finnes ikke lenger i den delte turen.",
    missing: "Lenken er ugyldig eller delingen er stoppet. Be den som delte turen om en ny lenke.",
    failed: "Kunne ikke laste inn turen. Sjekk nettforbindelsen og prøv igjen.",
    retry: "Prøv igjen",
  },
  en: {
    loading: "Opening the tour…",
    whole: "View full tour",
    missingStop: "This stop is no longer part of the shared tour.",
    missing: "The link is invalid or the tour is no longer shared. Ask the person who shared it for a new link.",
    failed: "The tour could not be loaded. Check your connection and try again.",
    retry: "Try again",
  },
  pt: {
    loading: "Abrindo o roteiro…",
    whole: "Ver roteiro completo",
    missingStop: "Esta parada não faz mais parte do roteiro compartilhado.",
    missing: "O link é inválido ou o roteiro deixou de ser compartilhado. Peça um novo link a quem compartilhou o roteiro.",
    failed: "Não foi possível carregar o roteiro. Verifique sua conexão e tente novamente.",
    retry: "Tentar novamente",
  },
};

function watchFragment(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

function readFragment() {
  return window.location.hash.slice(1);
}

export default function SharedTourViewer() {
  const locale = useLocale();
  const ui = locale === "nb" ? labels.nb : locale === "pt" ? labels.pt : labels.en;
  const fragment = useSyncExternalStore(watchFragment, readFragment, () => null);
  const link = fragment && parseTourFragment(fragment);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // A history restore can otherwise show an old version even after sharing was stopped.
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setAttempt(value => value + 1);
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  return <main className="explore shared-tour" lang={locale}>
    <h1><MapPinned size={20} aria-hidden />{outdoorCopy(locale).title}</h1>
    {fragment === null ? <p role="status">{ui.loading}</p> : link ? (
      <Tour key={attempt + ":" + link.token} {...link} ui={ui} retry={() => setAttempt(value => value + 1)} />
    ) : <p role="alert">{ui.missing}</p>}
  </main>;
}

type Result = { guide: Guide } | { error: "missing" | "failed" };

function Tour({ token, stopId, ui, retry }: { token: string; stopId?: string; ui: typeof labels.nb; retry: () => void }) {
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadSharedTour(token, signal).then(
      guide => { if (!signal.aborted) setResult({ guide }); },
      error => {
        if (!signal.aborted) setResult({ error: error instanceof Error && error.message === "not_found" ? "missing" : "failed" });
      },
    );
    return () => controller.abort();
  }, [token]);

  if (!result) return <p role="status">{ui.loading}</p>;
  if ("error" in result) return <>
    <p role="alert">{ui[result.error]}</p>
    {result.error === "failed" && <button type="button" onClick={retry}>{ui.retry}</button>}
  </>;
  return <GuideAnswersProvider guide={result.guide}>
    <OpenTour guide={result.guide} stopId={stopId} token={token} ui={ui} />
  </GuideAnswersProvider>;
}

// Keep a single loaded guide through hash navigation. No visit history is written to storage.
function OpenTour({ guide, stopId, token, ui }: { guide: Guide; stopId?: string; token: string; ui: typeof labels.nb }) {
  const [language, setLanguage] = useState(guide.language);
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set());
  const visit = useCallback((id: string) => setVisited(previous => withVisit(previous, id)), []);
  const shared = { token, visited, visit };
  const copy = exploreCopy(useLocale());
  if (stopId) return <SharedStop key={stopId} guide={guide} stopId={stopId} shared={shared}
    language={language} setLanguage={setLanguage} ui={ui} />;
  return <GuideViewer guide={guide} copy={copy} initialLanguage={language} onLanguage={setLanguage} shared={shared} />;
}

function SharedStop({ guide, stopId, shared, language, setLanguage, ui }: {
  guide: Guide; stopId: string; shared: SharedVisits; language: string; setLanguage: (language: string) => void; ui: typeof labels.nb;
}) {
  const copy = exploreCopy(useLocale());
  const audio = useRef<ExploreAudioControls>(null);
  const index = guide.stops.findIndex(stop => stop.id === stopId);
  const stop = guide.stops[index];
  const variants = Object.keys(guide.translations ?? {});
  const title = guide.translations?.[language]?.title.trim();
  const { visit } = shared;
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [stopId]);
  useEffect(() => {
    if (stop) visit(stop.id);
  }, [stop, visit]);

  return <article className="explore-guide shared-stop">
    <header>
      <h2 lang={title ? language : guide.language} dir="auto">{title || guide.title}</h2>
      <a className="explore-no-print" href={"#" + shared.token}>{ui.whole}<ChevronRight size={17} aria-hidden /></a>
    </header>
    {variants.length > 0 && <label className="explore-view-language explore-no-print">{copy.guideLanguage}
      <select className="tour-language-name" value={language} onChange={event => setLanguage(event.target.value)}>
        {[guide.language, ...variants].map(code => <option key={code} value={code}>{tourLanguageName(code)}</option>)}
      </select>
    </label>}
    <SharedStopTools guide={guide} shared={shared} language={language} current={stopId} onStart={() => audio.current?.pause()} />
    {stop ? <ol className="explore-guide-stops" start={index + 1}>
      <GuideStopCard stop={stop} number={index + 1} language={language} originalLanguage={guide.language} copy={copy} audioRef={audio} />
    </ol> : <p role="alert">{ui.missingStop}</p>}
  </article>;
}
