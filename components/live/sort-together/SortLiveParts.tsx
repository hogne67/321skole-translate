"use client";

import { useState, type CSSProperties, type DragEvent } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, Circle, GripVertical, Layers3, MessageCircle, Plus, RotateCcw, Shapes, Square, Triangle, Users, Eye, X } from "lucide-react";
import { completeSort, prepareSortActivity, type SortActivity, type SortAnswers, type SortDraft, type SortValidation } from "@/lib/live/sortTogether";
import type { SortResult } from "@/lib/live/sortSession";

export function SortShape({ index }: { index: number }) {
  const Icon = [Circle, Square, Triangle, Shapes][index % 4];
  return <Icon aria-hidden="true" size={20} strokeWidth={2.4} />;
}

export function SortEditor({ onStart, busy }: { onStart: (draft: SortDraft) => Promise<void>; busy: boolean }) {
  const t = useTranslations("teacherBoardIndex.sortTogether");
  function example(preset: string): SortDraft {
    const prefix = preset === "facts" ? "draft" : preset === "language" ? "language" : "maths";
    return { title: t(prefix + "Title"), groups: t.raw(prefix + "Groups") as string[], cards: (t.raw(prefix + "Cards") as string[]).join("\n") };
  }
  const [draft, setDraft] = useState(() => example("facts"));
  const [preset, setPreset] = useState("facts");
  const [error, setError] = useState<SortValidation | null>(null);
  async function start() {
    const checked = prepareSortActivity(draft);
    if (checked.error) { setError(checked.error); return; }
    setError(null); await onStart(draft);
  }
  return <>
    <section className="sort-hero"><div><span className="sort-eyebrow">{t("eyebrow")}</span><h1>{t("hero")}</h1><p>{t("intro")}</p><span className="sort-hero-tag"><MessageCircle size={16} aria-hidden="true" />{t("noRanking")}</span></div><div className="sort-art" aria-hidden="true"><span className="sort-art-orbit" /><div className="sort-art-card one"><Circle /><span /><span /></div><div className="sort-art-card two"><Triangle /><span /><span /></div><div className="sort-art-card three"><Square /><span /><span /></div><div className="sort-art-box left"><Circle /><Circle /><Circle /></div><div className="sort-art-box right"><Square /><Square /></div></div></section>
    <div className="sort-setup-layout"><section className="sort-editor" aria-labelledby="sort-create-title"><div className="sort-section-head"><span className="sort-step-icon"><Layers3 size={22} aria-hidden="true" /></span><div><h2 id="sort-create-title">{t("create")}</h2><p>{t("editHint")}</p></div></div>
      <fieldset className="sort-presets" disabled={busy}><legend>{t("choose")}</legend><div>{["facts", "language", "maths"].map(item => <button type="button" key={item} aria-pressed={preset === item} onClick={() => { setPreset(item); setDraft(example(item)); setError(null); }}>{t(item)}</button>)}</div></fieldset>
      <label className="sort-field"><span>{t("titleLabel")}</span><input maxLength={140} disabled={busy} value={draft.title} onChange={event => setDraft(value => ({ ...value, title: event.target.value }))} /></label>
      <fieldset className="sort-group-fields" disabled={busy}><legend>{t("groupsLabel")} <span>2–4</span></legend><div>{draft.groups.map((group, index) => <div key={index} className="sort-group-input" data-tone={index}><SortShape index={index} /><input aria-label={t("groupLabel", { number: index + 1 })} maxLength={40} value={group} onChange={event => setDraft(value => ({ ...value, groups: value.groups.map((label, i) => i === index ? event.target.value : label) }))} />{draft.groups.length > 2 ? <button type="button" aria-label={t("removeGroup", { number: index + 1 })} onClick={() => setDraft(value => ({ ...value, groups: value.groups.filter((_, i) => i !== index) }))}><X size={15} aria-hidden="true" /></button> : null}</div>)}</div>{draft.groups.length < 4 ? <button type="button" className="sort-add-group" onClick={() => setDraft(value => ({ ...value, groups: [...value.groups, ""] }))}><Plus size={16} aria-hidden="true" />{t("addGroup")}</button> : null}</fieldset>
      <label className="sort-field"><span>{t("cardsLabel")}<small>{t("cardCount", { count: draft.cards.split(/\r?\n/).filter(line => line.trim()).length })}</small></span><textarea rows={7} disabled={busy} value={draft.cards} onChange={event => setDraft(value => ({ ...value, cards: event.target.value }))} aria-describedby="sort-live-card-hint" /><small id="sort-live-card-hint">{t("live.cardsHint")}</small></label>
      {error ? <p role="alert" className="sort-error">{t("errors." + error)}</p> : null}
      <button type="button" className="sort-primary sort-start" disabled={busy} onClick={() => void start()}>{t(busy ? "live.creating" : "live.createSession")}<ArrowRight size={19} aria-hidden="true" /></button>
    </section><aside className="sort-how"><span className="sort-eyebrow">321 LIVE</span><h2>{t("stepsTitle")}</h2>{[Users, Eye, RotateCcw].map((Icon, index) => <div className="sort-how-step" key={index}><span><Icon size={20} aria-hidden="true" /></span><div><h3>{t("step" + (index + 1))}</h3><p>{t("step" + (index + 1) + "text")}</p></div></div>)}<p className="sort-live-privacy">{t("live.privacy")}</p></aside></div>
  </>;
}

export function SortStudentBoard({ id, round, activity, busy, onSubmit }: { id: string; round: number; activity: SortActivity; busy: boolean; onSubmit: (answers: SortAnswers) => Promise<void> }) {
  const t = useTranslations("teacherBoardIndex.sortTogether");
  const storageKey = "sort-draft:" + id + ":" + round;
  const [answers, setAnswers] = useState<SortAnswers>(() => {
    try { const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) || "{}"); return Object.fromEntries(activity.cards.flatMap(card => stored && typeof stored === "object" && card.id in stored && activity.groups.some(group => group.id === (stored as SortAnswers)[card.id]) ? [[card.id, (stored as SortAnswers)[card.id]]] : [])); } catch { return {}; }
  });
  const [selected, setSelected] = useState<string | null>(null);
  function place(cardId: string | null, group: string) {
    if (busy || !cardId || !activity.cards.some(card => card.id === cardId) || !activity.groups.some(item => item.id === group)) return;
    const next = { ...answers, [cardId]: group }; setAnswers(next); setSelected(null);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Sorting still works without browser storage. */ }
  }
  function drop(event: DragEvent<HTMLElement>, group: string) { event.preventDefault(); place(event.dataTransfer.getData("text/plain"), group); }
  const done = activity.cards.filter(card => answers[card.id]).length;
  const chosen = activity.cards.find(card => card.id === selected);
  function cardButton(card: SortActivity["cards"][number], placed = false) {
    return <button type="button" key={card.id} className="sort-word-card" disabled={busy} aria-pressed={selected === card.id} aria-label={t(placed ? "moveCard" : "selectCard", { card: card.label })} draggable={!busy} onDragStart={event => { event.dataTransfer.setData("text/plain", card.id); event.dataTransfer.effectAllowed = "move"; setSelected(card.id); }} onClick={() => setSelected(value => value === card.id ? null : card.id)}><GripVertical size={15} aria-hidden="true" /><span>{card.label}</span>{selected === card.id ? <Check size={17} aria-hidden="true" /> : null}</button>;
  }
  return <>
    {round === 2 ? <div className="sort-round-note"><RotateCcw size={20} aria-hidden="true" /><strong>{t("roundTwo")}</strong></div> : null}
    <div className="sort-selection-hint" role="status">{chosen ? t("chooseGroup", { card: chosen.label }) : done === activity.cards.length ? t("emptyPile") : t("chooseFirst")}</div>
    <section className="sort-card-pool" aria-labelledby="sort-live-unsorted"><h2 id="sort-live-unsorted">{t("unsorted")}<span>{activity.cards.length - done}</span></h2><div>{activity.cards.filter(card => !answers[card.id]).map(card => cardButton(card))}{done === activity.cards.length ? <p><Check size={20} aria-hidden="true" />{t("emptyPile")}</p> : null}</div></section>
    <div className="sort-drop-grid" style={{ "--sort-groups": activity.groups.length } as CSSProperties}>{activity.groups.map((group, index) => <section className="sort-drop-zone" key={group.id} data-tone={index} data-selected={!!selected} aria-label={group.label} onDragOver={event => event.preventDefault()} onDrop={event => drop(event, group.id)}><button type="button" className="sort-drop-heading" disabled={busy} aria-label={t("placeGroup", { group: group.label })} onClick={() => place(selected, group.id)}><SortShape index={index} /><strong>{group.label}</strong><span>{activity.cards.filter(card => answers[card.id] === group.id).length}</span>{selected ? <Plus size={18} aria-hidden="true" /> : null}</button><div>{activity.cards.filter(card => answers[card.id] === group.id).map(card => cardButton(card, true))}</div><button type="button" className="sort-drop-placeholder" disabled={!selected || busy} onClick={() => place(selected, group.id)}><Layers3 size={19} aria-hidden="true" />{t("dropHint")}</button></section>)}</div>
    <div className="sort-student-footer"><div><strong role="status">{t("progress", { done, total: activity.cards.length })}</strong><div className="sort-progress-dots" aria-hidden="true">{activity.cards.map((card, index) => <span key={card.id} data-done={index < done} />)}</div></div><button type="button" className="sort-primary" disabled={busy || !completeSort(activity, answers)} onClick={() => void onSubmit(answers)}>{t(busy ? "live.sending" : "send")}<ArrowRight size={18} aria-hidden="true" /></button></div>
  </>;
}

export function SortResults({ activity, first, second, round }: { activity: SortActivity; first: SortResult[]; second: SortResult[]; round: number }) {
  const t = useTranslations("teacherBoardIndex.sortTogether");
  const [focused, setFocused] = useState(activity.cards[Math.min(3, activity.cards.length - 1)].id);
  const card = activity.cards.find(card => card.id === focused) ?? activity.cards[0];
  const current = (round === 1 ? first : second).find(result => result.cardId === card.id);
  const previous = round === 2 ? first.find(result => result.cardId === card.id) : null;
  const maximum = Math.max(0, ...(current?.groups.map(group => group.percent) ?? []));
  return <section className="sort-results"><div className="sort-results-top"><div><span className="sort-eyebrow">{t(round === 2 ? "compareTitle" : maximum < 75 ? "disagreement" : "agreement")}</span><h2>“{card.label}”</h2></div><MessageCircle size={36} aria-hidden="true" /></div><fieldset className="sort-result-cards"><legend>{t("chooseCard")}</legend><div>{activity.cards.map((item, index) => <button type="button" key={item.id} aria-pressed={card.id === item.id} onClick={() => setFocused(item.id)}><span>{index + 1}</span>{item.label}</button>)}</div></fieldset><div className="sort-distribution-grid" style={{ "--sort-groups": activity.groups.length } as CSSProperties}>{current?.groups.map((group, index) => <div className="sort-distribution" data-tone={index} key={group.id}><div className="sort-distribution-title"><SortShape index={index} /><h3>{group.label}</h3></div>{previous ? <div className="sort-comparison"><div><span>{t("before")} · {previous.total}</span><strong>{previous.groups[index]?.percent ?? 0}%</strong><div className="sort-result-track"><span className="sort-before-bar" style={{ width: (previous.groups[index]?.percent ?? 0) + "%" }} /></div></div><div><span>{t("after")} · {current.total}</span><strong>{group.percent}%</strong><div className="sort-result-track" role="img" aria-label={t("responseLabel", { group: group.label, percent: group.percent, count: group.count })}><span style={{ width: group.percent + "%" }} /></div></div></div> : <><strong className="sort-percent">{group.percent}<small>%</small></strong><div className="sort-result-track" role="img" aria-label={t("responseLabel", { group: group.label, percent: group.percent, count: group.count })}><span style={{ width: group.percent + "%" }} /></div></>}<p>{t("votes", { count: group.count })}</p></div>)}</div><div className="sort-discussion"><span><MessageCircle size={22} aria-hidden="true" />{t("discussion")}</span></div></section>;
}
