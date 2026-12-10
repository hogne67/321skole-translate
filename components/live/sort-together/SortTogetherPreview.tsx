"use client";

import { useRef, useState, type CSSProperties, type DragEvent } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, Check, CheckCheck, ChevronRight, Circle, Eye, EyeOff, GraduationCap, GripVertical, Layers3, Maximize, MessageCircle, Monitor, Plus, Radio, RotateCcw, Send, Shapes, Sparkles, Square, Triangle, Users, X } from "lucide-react";
import { completeSort, exampleSortResponses, prepareSortActivity, sortDistribution, type SortActivity, type SortAnswers, type SortDraft, type SortResponse, type SortValidation } from "@/lib/live/sortTogether";
import "./sortTogether.css";

type View = "teacher" | "student" | "screen";
type Phase = "collecting" | "revealed";

function GroupShape({ index }: { index: number }) {
  const Icon = [Circle, Square, Triangle, Shapes][index % 4];
  return <Icon aria-hidden="true" size={20} strokeWidth={2.4} />;
}

function SortingArtwork() {
  return <div className="sort-art" aria-hidden="true"><span className="sort-art-orbit" /><div className="sort-art-card one"><Circle /><span /><span /></div><div className="sort-art-card two"><Triangle /><span /><span /></div><div className="sort-art-card three"><Square /><span /><span /></div><div className="sort-art-box left"><Circle /><Circle /><Circle /></div><div className="sort-art-box right"><Square /><Square /></div><span className="sort-art-spark"><Sparkles /></span></div>;
}

export default function SortTogetherPreview() {
  const t = useTranslations("teacherBoardIndex.sortTogether");
  const locale = useLocale();
  const makeDraft = (preset: "facts" | "language" | "maths"): SortDraft => {
    const prefix = preset === "facts" ? "draft" : preset === "language" ? "language" : "maths";
    return { title: t(prefix + "Title"), groups: t.raw(prefix + "Groups") as string[], cards: (t.raw(prefix + "Cards") as string[]).join("\n") };
  };
  const [draft, setDraft] = useState<SortDraft>(() => makeDraft("facts"));
  const [preset, setPreset] = useState("facts");
  const [view, setView] = useState<View>("teacher");
  const [presenting, setPresenting] = useState(false);
  const [activity, setActivity] = useState<SortActivity | null>(null);
  const [phase, setPhase] = useState<Phase>("collecting");
  const [round, setRound] = useState(1);
  const [answers, setAnswers] = useState<SortAnswers>({});
  const [submitted, setSubmitted] = useState<SortAnswers | null>(null);
  const [examples, setExamples] = useState<SortResponse[]>([]);
  const [previous, setPrevious] = useState<SortResponse[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focusCard, setFocusCard] = useState("card-3");
  const [error, setError] = useState<SortValidation | null>(null);
  const contentTitle = useRef<HTMLHeadingElement>(null);
  const responses: SortResponse[] = [...examples, ...(submitted ? [{ id: "preview-student", answers: submitted }] : [])];

  function changeView(next: View) {
    setPresenting(false); setView(next);
    requestAnimationFrame(() => contentTitle.current?.focus());
  }

  function start() {
    const result = prepareSortActivity(draft);
    if (result.error) { setError(result.error); return; }
    setError(null); setActivity(result.activity); setPhase("collecting"); setRound(1);
    setAnswers({}); setSubmitted(null); setExamples([]); setPrevious(null); setSelected(null);
    setFocusCard(result.activity.cards[Math.min(3, result.activity.cards.length - 1)].id);
    changeView("screen");
  }

  function retry() {
    setPrevious(responses.map(response => ({ ...response, answers: { ...response.answers } })));
    setRound(2); setPhase("collecting"); setAnswers({}); setSubmitted(null); setExamples([]); setSelected(null);
    requestAnimationFrame(() => contentTitle.current?.focus());
  }

  function place(cardId: string | null, groupId: string) {
    if (!activity || phase !== "collecting" || submitted || !cardId || !activity.cards.some(card => card.id === cardId) || !activity.groups.some(group => group.id === groupId)) return;
    setAnswers(value => ({ ...value, [cardId]: groupId })); setSelected(null);
  }

  function drop(event: DragEvent<HTMLElement>, groupId: string) {
    event.preventDefault(); place(event.dataTransfer.getData("text/plain"), groupId);
  }

  function cardButton(card: SortActivity["cards"][number], placed = false) {
    return <button type="button" key={card.id} className="sort-word-card" aria-pressed={selected === card.id} aria-label={t(placed ? "moveCard" : "selectCard", { card: card.label })}
      draggable={!submitted && phase === "collecting"} onDragStart={event => { event.dataTransfer.setData("text/plain", card.id); event.dataTransfer.effectAllowed = "move"; setSelected(card.id); }}
      onClick={() => setSelected(value => value === card.id ? null : card.id)} disabled={!!submitted || phase !== "collecting"}>
      <GripVertical size={15} aria-hidden="true" /><span>{card.label}</span>{selected === card.id ? <Check size={17} aria-hidden="true" /> : null}
    </button>;
  }

  const chosenCard = activity?.cards.find(card => card.id === selected);
  const done = activity?.cards.filter(card => activity.groups.some(group => group.id === answers[card.id])).length ?? 0;
  const focused = activity?.cards.find(card => card.id === focusCard) ?? activity?.cards[0];
  const distribution = activity && focused ? sortDistribution(activity, responses, focused.id) : null;
  const oldDistribution = activity && focused && previous ? sortDistribution(activity, previous, focused.id) : null;
  const largest = Math.max(0, ...(distribution?.groups.map(group => group.percent) ?? []));

  return <main className="sort-preview" lang={locale} data-presenting={presenting}>
    {presenting ? <button type="button" className="sort-exit-screen" onClick={() => setPresenting(false)} aria-label={t("closeScreen")}><X size={21} aria-hidden="true" /></button> : null}
    <div className="sort-topbar"><Link href={"/" + locale + "/teacher/board"}><ArrowLeft size={17} aria-hidden="true" />{t("back")}</Link><span><Radio size={15} aria-hidden="true" />321 LIVE <b>/</b> {t("title")}</span><span className="sort-preview-badge"><Sparkles size={13} aria-hidden="true" />{t("preview")}</span></div>
    <div className="sort-shell">
      <div className="sort-demo-note">{t("notice")}</div>
      <nav className="sort-view-nav" aria-label={t("preview")}>
        {(["teacher", "student", "screen"] as const).map((item, index) => {
          const Icon = [GraduationCap, Users, Monitor][index];
          return <button type="button" key={item} aria-pressed={view === item} onClick={() => changeView(item)}><Icon size={18} aria-hidden="true" />{t(item)}<span>{index + 1}</span></button>;
        })}
      </nav>

      {view === "teacher" ? <>
        <section className="sort-hero"><div><span className="sort-eyebrow">{t("eyebrow")}</span><h1 ref={contentTitle} tabIndex={-1}>{t("hero")}</h1><p>{t("intro")}</p><span className="sort-hero-tag"><MessageCircle size={16} aria-hidden="true" />{t("noRanking")}</span></div><SortingArtwork /></section>
        <div className="sort-setup-layout">
          <section className="sort-editor" aria-labelledby="sort-create-title">
            <div className="sort-section-head"><span className="sort-step-icon"><Layers3 size={22} aria-hidden="true" /></span><div><h2 id="sort-create-title">{t("create")}</h2><p>{t("editHint")}</p></div></div>
            <fieldset className="sort-presets"><legend>{t("choose")}</legend><div>{(["facts", "language", "maths"] as const).map(item => <button type="button" key={item} aria-pressed={preset === item} onClick={() => { setDraft(makeDraft(item)); setPreset(item); setError(null); }}>{t(item)}</button>)}</div></fieldset>
            <label className="sort-field"><span>{t("titleLabel")}</span><input maxLength={140} value={draft.title} onChange={event => setDraft(value => ({ ...value, title: event.target.value }))} /></label>
            <fieldset className="sort-group-fields"><legend>{t("groupsLabel")} <span>2–4</span></legend><div>{draft.groups.map((group, index) => <div key={index} className="sort-group-input" data-tone={index}><GroupShape index={index} /><input aria-label={t("groupLabel", { number: index + 1 })} maxLength={40} value={group} onChange={event => setDraft(value => ({ ...value, groups: value.groups.map((label, i) => i === index ? event.target.value : label) }))} />{draft.groups.length > 2 ? <button type="button" aria-label={t("removeGroup", { number: index + 1 })} onClick={() => setDraft(value => ({ ...value, groups: value.groups.filter((_, i) => i !== index) }))}><X size={15} /></button> : null}</div>)}</div>{draft.groups.length < 4 ? <button type="button" className="sort-add-group" onClick={() => setDraft(value => ({ ...value, groups: [...value.groups, ""] }))}><Plus size={16} aria-hidden="true" />{t("addGroup")}</button> : null}</fieldset>
            <label className="sort-field"><span>{t("cardsLabel")} <small>{t("cardCount", { count: draft.cards.split(/\r?\n/).filter(line => line.trim()).length })}</small></span><textarea rows={7} value={draft.cards} onChange={event => setDraft(value => ({ ...value, cards: event.target.value }))} aria-describedby="sort-card-hint" /><small id="sort-card-hint">{t("cardsHint")}</small></label>
            {error ? <p className="sort-error" role="alert">{t("errors." + error)}</p> : null}
            <button type="button" className="sort-primary sort-start" onClick={start}>{t(activity ? "restart" : "start")}<ArrowRight size={19} aria-hidden="true" /></button>
          </section>
          <aside className="sort-how"><span className="sort-eyebrow">321 LIVE</span><h2>{t("stepsTitle")}</h2>{([1, 2, 3] as const).map((step, index) => { const Icon = [Users, Eye, RotateCcw][index]; return <div className="sort-how-step" key={step}><span><Icon size={20} aria-hidden="true" /></span><div><h3>{t("step" + step)}</h3><p>{t("step" + step + "text")}</p></div></div>; })}<div className="sort-how-bottom"><span /><span /><span /><span /><span /><span /></div></aside>
        </div>
      </> : !activity ? <section className="sort-before-start"><Layers3 size={48} aria-hidden="true" /><h1 ref={contentTitle} tabIndex={-1}>{t("startFirst")}</h1><p>{t("startFirstText")}</p><button className="sort-primary" type="button" onClick={() => changeView("teacher")}>{t("openTeacher")}<ArrowRight size={18} /></button></section> : <>
        <header className="sort-session-header"><div><span className="sort-eyebrow">{view === "student" ? t("studentKicker") : "321 LIVE · " + t("title")}</span><h1 ref={contentTitle} tabIndex={-1}>{activity.title}</h1><p>{view === "student" ? t(round === 2 ? "roundTwoText" : "studentIntro") : t("noStudentNames")}</p></div><div className="sort-session-badges"><span>{t("round", { number: round })}</span><span className="sort-phase" data-revealed={phase === "revealed"}>{t(phase === "collecting" ? "collecting" : "revealed")}</span></div></header>

        {view === "student" ? <>
          {submitted || phase === "revealed" ? <section className="sort-student-confirmation"><span className="sort-confirm-icon">{submitted ? <CheckCheck size={36} /> : <MessageCircle size={36} />}</span><h2>{t(submitted ? "sentTitle" : "closedTitle")}</h2><p>{t(submitted ? "sentText" : "closedText")}</p><button type="button" className="sort-secondary" onClick={() => changeView("screen")}>{t("openScreen")}<Monitor size={17} /></button></section> : <>
            {round === 2 ? <div className="sort-round-note"><RotateCcw size={20} aria-hidden="true" /><strong>{t("roundTwo")}</strong></div> : null}
            <div className="sort-selection-hint" role="status">{chosenCard ? t("chooseGroup", { card: chosenCard.label }) : done === activity.cards.length ? t("emptyPile") : t("chooseFirst")}</div>
            <section className="sort-card-pool" aria-labelledby="sort-unsorted"><h2 id="sort-unsorted">{t("unsorted")}<span>{activity.cards.length - done}</span></h2><div>{activity.cards.filter(card => !answers[card.id]).map(card => cardButton(card))}{done === activity.cards.length ? <p><CheckCheck size={20} aria-hidden="true" />{t("emptyPile")}</p> : null}</div></section>
            <div className="sort-drop-grid" style={{ "--sort-groups": activity.groups.length } as CSSProperties}>{activity.groups.map((group, index) => <section key={group.id} className="sort-drop-zone" data-tone={index} data-selected={!!selected} aria-label={group.label} onDragOver={event => event.preventDefault()} onDrop={event => drop(event, group.id)}><button type="button" className="sort-drop-heading" onClick={() => place(selected, group.id)} aria-label={t("placeGroup", { group: group.label })}><GroupShape index={index} /><strong>{group.label}</strong><span>{activity.cards.filter(card => answers[card.id] === group.id).length}</span>{selected ? <Plus size={18} aria-hidden="true" /> : null}</button><div>{activity.cards.filter(card => answers[card.id] === group.id).map(card => cardButton(card, true))}</div><button className="sort-drop-placeholder" type="button" disabled={!selected} onClick={() => place(selected, group.id)}>{selected ? <Plus size={19} aria-hidden="true" /> : <Layers3 size={19} aria-hidden="true" />}{t("dropHint")}</button></section>)}</div>
            <div className="sort-student-footer"><div><strong role="status">{t("progress", { done, total: activity.cards.length })}</strong><div className="sort-progress-dots" aria-hidden="true">{activity.cards.map((card, index) => <span key={card.id} data-done={index < done} />)}</div></div><button type="button" className="sort-primary" disabled={!completeSort(activity, answers)} onClick={() => { if (phase === "collecting" && completeSort(activity, answers)) { setSubmitted({ ...answers }); setSelected(null); } }}>{t("send")}<Send size={18} aria-hidden="true" /></button></div>
          </>}
        </> : <>
          <div className="sort-host-controls"><span className="sort-response-count"><Users size={19} aria-hidden="true" />{t("responseCount", { count: responses.length })}</span><div><button type="button" className="sort-secondary sort-present-button" onClick={() => { setPresenting(true); requestAnimationFrame(() => contentTitle.current?.focus()); }}><Maximize size={16} aria-hidden="true" />{t("presentScreen")}</button><button type="button" className="sort-secondary sort-example-button" disabled={examples.length > 0} onClick={() => setExamples(exampleSortResponses(activity, round))}><Sparkles size={16} aria-hidden="true" />{t(examples.length ? "examplesAdded" : "examples")}</button><button type="button" className="sort-primary" disabled={!responses.length} onClick={() => setPhase(value => value === "collecting" ? "revealed" : "collecting")}>{phase === "collecting" ? <Eye size={18} aria-hidden="true" /> : <EyeOff size={18} aria-hidden="true" />}{t(phase === "collecting" ? "showResults" : "hideResults")}</button></div></div>
          {phase === "collecting" ? <section className="sort-hidden-stage"><div className="sort-hidden-art" aria-hidden="true"><span><Circle /></span><span><Triangle /></span><span><Square /></span><EyeOff /></div><h2>{t("emptyTitle")}</h2><p>{t("emptyText")}</p><button type="button" className="sort-secondary" onClick={() => changeView("student")}>{t("student")}<ArrowRight size={17} /></button><small>{t("emptyHint")}</small></section> : <section className="sort-results">
            <div className="sort-results-top"><div><span className="sort-eyebrow">{t(previous ? "compareTitle" : largest < 75 ? "disagreement" : "agreement")}</span><h2>“{focused?.label}”</h2></div><MessageCircle size={36} aria-hidden="true" /></div>
            <fieldset className="sort-result-cards"><legend>{t("chooseCard")}</legend><div>{activity.cards.map((card, index) => <button type="button" key={card.id} aria-pressed={focused?.id === card.id} onClick={() => setFocusCard(card.id)}><span>{index + 1}</span>{card.label}</button>)}</div></fieldset>
            <div className="sort-distribution-grid" style={{ "--sort-groups": activity.groups.length } as CSSProperties}>{distribution?.groups.map((group, index) => <div className="sort-distribution" data-tone={index} key={group.id}><div className="sort-distribution-title"><GroupShape index={index} /><h3>{group.label}</h3></div>{previous ? <div className="sort-comparison"><div><span>{t("before")}</span><strong>{oldDistribution?.groups[index].percent ?? 0}%</strong><div className="sort-result-track"><span className="sort-before-bar" style={{ width: (oldDistribution?.groups[index].percent ?? 0) + "%" }} /></div></div><div><span>{t("after")}</span><strong>{group.percent}%</strong><div className="sort-result-track" role="img" aria-label={t("responseLabel", { group: group.label, percent: group.percent, count: group.count })}><span style={{ width: group.percent + "%" }} /></div></div></div> : <><strong className="sort-percent">{group.percent}<small>%</small></strong><div className="sort-result-track" role="img" aria-label={t("responseLabel", { group: group.label, percent: group.percent, count: group.count })}><span style={{ width: group.percent + "%" }} /></div></>}<p>{t("votes", { count: group.count })}</p></div>)}</div>
            <div className="sort-discussion"><span><MessageCircle size={22} aria-hidden="true" />{t("discussion")}</span>{round === 1 ? <button type="button" className="sort-primary" onClick={retry}><RotateCcw size={17} aria-hidden="true" />{t("retry")}</button> : <button type="button" className="sort-secondary" onClick={() => changeView("teacher")}>{t("newActivity")}<ChevronRight size={18} aria-hidden="true" /></button>}</div>
          </section>}
        </>}
      </>}
      <footer className="sort-page-footer"><span><Shapes size={16} aria-hidden="true" />321 LIVE</span><span>{t("previewOnly")}</span></footer>
    </div>
  </main>;
}
