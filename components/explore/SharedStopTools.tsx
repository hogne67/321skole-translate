"use client";

import { useId, useState } from "react";
import { useLocale } from "next-intl";
import { Check, ChevronDown, ScanQrCode } from "lucide-react";
import type { Guide } from "@/lib/explore/guide";
import { readStopCode } from "@/lib/explore/stopScan";
import { tourShareFragment } from "@/lib/explore/tourSharing";
import { exploreCopy } from "./copy";
import { GuideAnswerStatus } from "./GuideAnswers";
import { GuideAnswerBook, GuideFinishNotice } from "./GuideAnswerBook";
import StopQrScanner from "./StopQrScanner";

export type SharedVisits = {
  token: string;
  visited: ReadonlySet<string>;
  visit: (stopId: string) => void;
};

const labels = {
  nb: {
    scan: "Skann post", next: "Skann neste post", again: "Skann igjen", list: "Postliste", remaining: "Ikke besøkt",
    help: "Uten kamera? Trykk på en post for å åpne den og merke den som besøkt.",
    local: "Besøkene huskes bare mens du har turen åpen.",
  },
  en: {
    scan: "Scan stop", next: "Scan next stop", again: "Scan again", list: "Stops", remaining: "Not visited",
    help: "No camera? Select a stop to open it and mark it as visited.",
    local: "Visits are remembered only while this tour is open.",
  },
  pt: {
    scan: "Ler QR", next: "Ler próximo QR", again: "Ler novamente", list: "Lista de pontos", remaining: "Não visitado",
    help: "Sem câmera? Selecione um ponto para abri-lo e marcá-lo como visitado.",
    local: "As visitas são lembradas apenas enquanto o roteiro está aberto.",
  },
};

function useScanLabels() {
  const locale = useLocale();
  return locale === "nb" ? labels.nb : locale === "pt" ? labels.pt : labels.en;
}

export function ScanStopButton({ guide, shared, onScan, onStart, compact }: {
  guide: Guide; shared: SharedVisits; onScan: (id: string) => void; onStart?: () => void; compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ui = useScanLabels();
  const label = shared.visited.size === guide.stops.length ? ui.again : shared.visited.size ? ui.next : ui.scan;
  return <>
    <button type="button" className="scan-stop-button" aria-label={label} title={label} aria-haspopup="dialog"
      onClick={() => { onStart?.(); setOpen(true); }}>
      <ScanQrCode size={21} aria-hidden />
      {!compact && <span>{label}</span>}
    </button>
    {open && <StopQrScanner onClose={() => setOpen(false)} onRead={value => {
      const result = readStopCode(value, window.location.origin, shared.token, guide.stops);
      if ("error" in result) return result.error;
      setOpen(false);
      onScan(result.stopId);
      return null;
    }} />}
  </>;
}

export function SharedStopTools({ guide, language, shared, current, onStart }: {
  guide: Guide; language: string; shared: SharedVisits; current?: string; onStart?: () => void;
}) {
  const copy = exploreCopy(useLocale());
  const ui = useScanLabels();
  const [expanded, setExpanded] = useState(false);
  const list = useId();
  const count = shared.visited.size;
  const total = guide.stops.length;
  const progress = copy.walkVisits.replace("{count}", String(count)).replace("{total}", String(total));

  function showStop(id: string) {
    setExpanded(false);
    if (current !== id) window.location.hash = tourShareFragment(shared.token, id);
    else window.scrollTo({ top: 0, behavior: "instant" });
  }

  return <section className="scan-stops explore-no-print" aria-label={ui.list}>
    {current && guide.stops.some(stop => stop.id === current) && <GuideFinishNotice guide={guide} language={language}
      allVisited={count === total} onStop={showStop} />}
    <div className="scan-actions">
      <ScanStopButton guide={guide} shared={shared} onScan={showStop} onStart={onStart} />
      <button type="button" className="scan-progress" aria-controls={list} aria-expanded={expanded}
        aria-label={ui.list + " · " + progress}
        onClick={() => setExpanded(was => !was)}>
        <span role="status">{progress}</span>
        <ChevronDown size={17} aria-hidden />
        <progress max={total} value={count} aria-label={progress} aria-hidden />
      </button>
      <GuideAnswerBook guide={guide} language={language} onStop={showStop} />
    </div>
    <div className="scan-list" hidden={!expanded} id={list}>
      <p>{ui.help}</p>
      <ol>
        {guide.stops.map((stop, index) => {
          const seen = shared.visited.has(stop.id);
          const translated = stop.translations?.[language]?.title.trim();
          return <li key={stop.id}>
            <button type="button" data-visited={seen} aria-current={current === stop.id ? "step" : undefined}
              onClick={() => showStop(stop.id)}>
              <span className="explore-number">{index + 1}</span>
              <span>
                <bdi lang={translated ? language : guide.language}>{translated || stop.title.trim() || copy.stop}</bdi>
                {expanded && <GuideAnswerStatus stop={stop} language={language} original={guide.language} copy={copy} compact />}
              </span>
              <span className="scan-check" role="img" aria-label={seen ? copy.visited : ui.remaining}>
                {seen && <Check size={15} strokeWidth={3} aria-hidden />}
              </span>
            </button>
          </li>;
        })}
      </ol>
      <p>{ui.local}</p>
    </div>
  </section>;
}
