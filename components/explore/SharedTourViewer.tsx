"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { MapPinned } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import { loadSharedTour } from "@/lib/explore/sharedTour.client";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import GuideViewer from "./GuideViewer";
import "./explore.css";
import "./sharedTour.css";

const labels = {
  nb: {
    loading: "Åpner turen …",
    missing: "Lenken er ugyldig eller delingen er stoppet. Be den som delte turen om en ny lenke.",
    failed: "Kunne ikke laste inn turen. Sjekk nettforbindelsen og prøv igjen.",
    retry: "Prøv igjen",
  },
  en: {
    loading: "Opening the tour…",
    missing: "The link is invalid or the tour is no longer shared. Ask the person who shared it for a new link.",
    failed: "The tour could not be loaded. Check your connection and try again.",
    retry: "Try again",
  },
  pt: {
    loading: "Abrindo o roteiro…",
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
  const token = useSyncExternalStore(watchFragment, readFragment, () => null);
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
    {token === null ? <p role="status">{ui.loading}</p> : (
      <Tour key={attempt + ":" + token} token={token} ui={ui} retry={() => setAttempt(value => value + 1)} />
    )}
  </main>;
}

type Result = { guide: Guide } | { error: "missing" | "failed" };

function Tour({ token, ui, retry }: { token: string; ui: typeof labels.nb; retry: () => void }) {
  const locale = useLocale();
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    if (!token) return;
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

  if (!token) return <p role="alert">{ui.missing}</p>;
  if (!result) return <p role="status">{ui.loading}</p>;
  if ("error" in result) return <>
    <p role="alert">{ui[result.error]}</p>
    {result.error === "failed" && <button type="button" onClick={retry}>{ui.retry}</button>}
  </>;
  return <GuideViewer guide={result.guide} copy={exploreCopy(locale)} />;
}
