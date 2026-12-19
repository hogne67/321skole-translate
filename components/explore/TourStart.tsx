"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowLeft, ArrowRight, Clock3, Cloud, FileUp, FolderOpen, MapPinned, Sparkles } from "lucide-react";
import { manuscriptCopy } from "./manuscriptCopy";
import { listLocalDrafts, type LocalExploreDraft } from "@/lib/explore/localDrafts.client";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";

export function DraftList({ items, busy, onOpen }: {
  items: LocalExploreDraft[]; busy: boolean; onOpen: (id: string) => void;
}) {
  const locale = useLocale();
  const copy = exploreCopy(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return <section className="outdoor-list" aria-label={copy.openDraft}>
    {items.length ? items.map(item => <button key={item.id} type="button" disabled={busy} onClick={() => onOpen(item.id)}>
      <Clock3 size={16} aria-hidden />
      <strong>{item.title || copy.untitled}</strong>
      <time dateTime={new Date(item.updatedAt).toISOString()}>{date.format(item.updatedAt)}</time>
      <ArrowRight size={16} aria-hidden />
    </button>) : <p>{copy.emptyDrafts}</p>}
  </section>;
}

export default function TourStart({ owner, busy, drafts, onStart, onOpen, onToggle, onImport, children }: {
  owner: string; busy: boolean; drafts: LocalExploreDraft[] | null;
  onStart: (plan: boolean) => void; onOpen: (id: string) => void; onToggle: () => void; onImport: () => void; children: ReactNode;
}) {
  const locale = useLocale();
  const copy = exploreCopy(locale);
  const ui = outdoorCopy(locale);
  const importUi = manuscriptCopy(locale);
  const [recent, setRecent] = useState<LocalExploreDraft[]>([]);
  useEffect(() => {
    let active = true;
    listLocalDrafts(owner).then(items => {
      if (active) setRecent(items.slice(0, 3));
    }).catch(() => { /* The explicit open action reports unavailable browser storage. */ });
    return () => { active = false; };
  }, [owner]);

  return <main className="outdoor-page">
    <Link href={`/${locale}/321explore`} className="outdoor-back"><ArrowLeft size={17} aria-hidden />{ui.all}</Link>
    <section className="outdoor-intro">
      <strong>{ui.builder}</strong>
      <h1>{ui.newTour} <small>Beta</small></h1>
      <p>{ui.builderIntro}</p>
      <ol>{ui.steps.map(([title, detail], index) => <li key={title}>
        <strong><span>{index + 1}</span>{title}</strong>
        <p>{detail}</p>
      </li>)}</ol>
    </section>
    <section className="outdoor-start">
      <h2>{ui.start}</h2>
      <div className="outdoor-grid">
        {[false, true].map(ai => {
          const Icon = ai ? Sparkles : MapPinned;
          return <button key={String(ai)} type="button" disabled={busy} onClick={() => onStart(ai)}>
            <Icon size={26} aria-hidden />
            <span><strong>{ai ? ui.ai : ui.manual}</strong>{ai ? ui.aiInfo : ui.manualInfo}</span>
            <ArrowRight size={18} aria-hidden />
          </button>;
        })}
        <button type="button" disabled={busy} onClick={onImport}>
          <FileUp size={26} aria-hidden /><span><strong>{importUi.start}</strong>{importUi.startInfo}</span>
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
      <div className="outdoor-options">
        <Link href={`/${locale}/content?filter=tour`}><Cloud size={18} aria-hidden />{ui.openAccount}</Link>
        <button type="button" disabled={busy} aria-expanded={Boolean(drafts)} onClick={onToggle}>
          <FolderOpen size={18} aria-hidden />{drafts ? copy.closeDrafts : ui.openLocal}
        </button>
        {children}
      </div>
    </section>
    <section className="outdoor-recent">
      {(drafts || recent.length > 0) && <h2>{drafts ? copy.openDraft : ui.recent}</h2>}
      {(drafts || recent.length > 0) && <p>{copy.localDrafts}</p>}
      {(drafts || recent.length > 0) && <DraftList items={drafts ?? recent} busy={busy} onOpen={onOpen} />}
    </section>
  </main>;
}
