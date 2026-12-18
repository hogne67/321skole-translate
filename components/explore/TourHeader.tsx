"use client";

import { useEffect, useRef, type ReactNode, type Ref } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowLeft, Ellipsis, Eye, Pencil, Printer, Save, Share2 } from "lucide-react";
import { exploreCopy } from "./copy";
import { outdoorCopy } from "./outdoorCopy";
import { spaceExploreCopy } from "./spaceCopy";

export default function TourHeader({ title, stops, languages, dirty, saved, account, editing, busy, sharing, onNew,
  onPreview, onSave, onShare, shareRef, children }: {
  title: string; stops: number; languages: number; dirty: boolean; saved?: number; account: boolean;
  editing: boolean; busy: boolean; sharing: boolean; onNew: () => void; onPreview: () => void;
  onSave: () => void; onShare: () => void; shareRef: Ref<HTMLButtonElement>; children: ReactNode;
}) {
  const locale = useLocale();
  const copy = exploreCopy(locale);
  const ui = outdoorCopy(locale);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(event: Event) {
      if (menu.current?.open && event.target instanceof Node && !menu.current.contains(event.target)) menu.current.open = false;
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, []);
  const Action = editing ? Eye : Pencil;
  const savedTime = saved && new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(saved);
  return <header className="tour-header explore-no-print">
    <div className="tour-breadcrumb">
      <Link href={`/${locale}/321explore`} className="outdoor-back" aria-disabled={busy}
        onNavigate={event => { if (busy || (dirty && !window.confirm(copy.unsavedDraft))) event.preventDefault(); }}>
        <ArrowLeft size={16} aria-hidden />{ui.title}
      </Link>
      <span aria-hidden>/</span><button type="button" disabled={busy} onClick={onNew}>{ui.builder}</button>
      <span aria-hidden>/</span>
      <Link href={`/${locale}/content?filter=tour`} className="outdoor-back" aria-disabled={busy}
        onNavigate={event => { if (busy || (dirty && !window.confirm(copy.unsavedDraft))) event.preventDefault(); }}>
        {ui.myContent}
      </Link>
    </div>
    <div className="tour-title">
      <h1 dir="auto">{title || copy.untitled}</h1>
      <p>
        <span>{account ? ui.myContent : saved ? ui.local : spaceExploreCopy(locale).draft}</span>
        <span>{stops} {stops === 1 ? ui.stop : ui.stops}</span>
        <span>{languages} {languages === 1 ? ui.language : ui.languages}</span>
        <span role="status">{dirty ? copy.unsavedChanges : savedTime ? copy.savedAt.replace("{time}", savedTime) : null}</span>
      </p>
    </div>
    <div className="tour-actions">
      <button type="button" disabled={busy} onClick={onSave}><Save size={16} aria-hidden />{account ? ui.save : ui.saveAccount}</button>
      <button type="button" disabled={busy} onClick={onPreview}>
        <Action size={16} aria-hidden />{editing ? ui.preview : ui.edit}
      </button>
      {!editing && <button type="button" disabled={busy} onClick={() => window.print()}><Printer size={16} aria-hidden />{copy.print}</button>}
      <button type="button" className="tour-share" ref={shareRef} disabled={busy} aria-expanded={sharing} onClick={onShare}>
        <Share2 size={16} aria-hidden />{ui.share}
      </button>
      <details className="tour-options" ref={menu} onKeyDown={event => {
        if (event.key === "Escape" && menu.current) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}>
        <summary title={ui.more} aria-label={ui.more}><Ellipsis size={20} aria-hidden /></summary>
        <div onClick={event => {
          if (event.target instanceof Element && event.target.closest("button") && menu.current) {
            menu.current.open = false;
            menu.current.querySelector("summary")?.focus();
          }
        }}>{children}</div>
      </details>
    </div>
  </header>;
}
