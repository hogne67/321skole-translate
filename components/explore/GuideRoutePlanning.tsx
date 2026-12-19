import { useId, useState } from "react";
import { useLocale } from "next-intl";
import { Check, Sparkles } from "lucide-react";
import ManuscriptField from "./ManuscriptField";
import { speechHeaders } from "@/lib/audio/headers.client";
import { GUIDE_LEVELS, MAX_STOPS, type Guide } from "@/lib/explore/guide";
import { EXPLORE_CATEGORIES, MAX_SCRIPT_WORDS, MIN_SCRIPT_WORDS, validScriptLength, type ExplorePlan } from "@/lib/explore/generation";
import { FACT_LIMIT, MANUSCRIPT_BATCH, readManuscripts, type ReviewItem, type RouteReview } from "@/lib/explore/routeManuscript";
import { POST_FIELDS } from "@/lib/explore/localization";
import { MAX_TASKS, stopTasks } from "@/lib/explore/tasks";
import { taskCopy } from "./taskCopy";
import type { ExploreCopy } from "./copy";

export function routeBrief(guide: Guide, plan: ExplorePlan) {
  const stops = guide.stops.map(({ id, title }) => ({
    id, title, facts: plan.stopFacts && Object.hasOwn(plan.stopFacts, id) ? plan.stopFacts[id] : "",
  }));
  const request = { mode: "manuscripts", topic: guide.title, language: guide.language, level: guide.level, place: plan.place,
    categories: plan.categories, words: plan.words, notes: plan.notes, stops };
  // Only the brief is sent. Reordering or editing a script invalidates the local review.
  const key = JSON.stringify([request, guide.stops.map(stop => stop.text)]);
  return { request, stops, key };
}

export default function GuideRoutePlanning({ plan, guide, copy, busy, review, onReview, onBusy, onApply,
  onPlan, onLevel, onTitle, onAdd }: {
  plan: ExplorePlan; guide: Guide; copy: ExploreCopy; busy: boolean; review: RouteReview | null;
  onReview: (review: RouteReview) => void; onBusy: (busy: boolean) => void; onApply: (items: ReviewItem[]) => void;
  onPlan: (patch: Partial<ExplorePlan>) => void; onLevel: (level: Guide["level"]) => void;
  onTitle: (id: string, title: string) => void; onAdd: () => void;
}) {
  const categoryId = useId();
  const tasks = taskCopy(useLocale());
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const level = guide.level;
  const { request, stops, key } = routeBrief(guide, plan);
  const items = review?.key === key ? review.items : [];
  const remaining = items.length < stops.length;
  const named = stops.every(stop => stop.title.trim());
  function edit(id: string, patch: Partial<ReviewItem>) {
    onReview({ key, items: items.map(item => item.id === id ? { ...item, ...patch } : item) });
  }

  async function generate() {
    if (busy || generating || !named || !remaining || !validScriptLength(plan.words)) return;
    setError("");
    setGenerating(true);
    onBusy(true);
    const collected = [...items];
    try {
      for (let offset = items.length; offset < stops.length; offset += MANUSCRIPT_BATCH) {
        const response = await fetch("/api/explore/draft", { method: "POST", headers: await speechHeaders(),
          body: JSON.stringify({ ...request, offset }) });
        if (!response.ok) throw new Error(response.status === 429 || response.status === 403 ? copy.languageQuota : copy.aiError);
        const result = readManuscripts(await response.json(), stops.slice(offset, offset + MANUSCRIPT_BATCH));
        if (!result) throw new Error(copy.aiError);
        result.forEach((item, index) => {
          const stop = guide.stops[offset + index];
          collected.push({ ...item, useText: !stop.text.trim(), useTask: stopTasks(stop).length < MAX_TASKS });
        });
        onReview({ key, items: [...collected] });
      }
    } catch (reason) {
      setError(reason instanceof Error && reason.message === copy.languageQuota ? copy.languageQuota : copy.aiError);
    } finally {
      setGenerating(false);
      onBusy(false);
    }
  }

  return <div className="explore-planning">
    <div className="explore-plan-brief">
      <label>{copy.planPlace}
        <input value={plan.place} maxLength={140} placeholder={copy.planPlaceExample}
          onChange={event => onPlan({ place: event.target.value })} />
      </label>
      <div className="explore-plan-categories" role="group" aria-labelledby={categoryId}>
        <span id={categoryId}>{copy.planCategories}</span>
        <div className="explore-actions">
          {EXPLORE_CATEGORIES.map(category => {
            const chosen = plan.categories.includes(category);
            return <button key={category} type="button" aria-pressed={chosen} onClick={() => onPlan({
              categories: chosen ? plan.categories.filter(item => item !== category) : [...plan.categories, category],
            })}>
              {chosen && <Check size={14} aria-hidden="true" />}{copy.categoryLabels[category]}
            </button>;
          })}
        </div>
      </div>
      <div className="explore-plan-numbers">
        <label>{copy.level}
          <select value={level} onChange={event => onLevel(GUIDE_LEVELS[event.target.selectedIndex])}>
            {GUIDE_LEVELS.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>{copy.planWords}
          <input type="number" required min={MIN_SCRIPT_WORDS} max={MAX_SCRIPT_WORDS} step={1} value={plan.words || ""}
            onChange={event => onPlan({ words: Number(event.target.value) })} />
        </label>
      </div>
      <label>{copy.planNotes}
        <textarea rows={2} maxLength={650} value={plan.notes} placeholder={copy.planNotesExample}
          onChange={event => onPlan({ notes: event.target.value })} />
      </label>
    </div>
    <section className="explore-authored-stops">
      <h3>{copy.stops}</h3>
      <p>{copy.authoredHelp}</p>
      {plan.knownStops && <details><summary>{copy.previousStops}</summary><p style={{ whiteSpace: "pre-line" }}>{plan.knownStops}</p></details>}
      {stops.map(({ id, title, facts }, index) => <div className="explore-authored-stop" key={id}>
        <label>{copy.stop} {index + 1}<input maxLength={POST_FIELDS.title} value={title} dir="auto"
          onChange={event => onTitle(id, event.target.value)} /></label>
        <label>{copy.stopFacts}<textarea rows={2} maxLength={FACT_LIMIT} value={facts} dir="auto"
          onChange={event => onPlan({ stopFacts: { ...plan.stopFacts, [id]: event.target.value } })} /></label>
      </div>)}
      <button type="button" disabled={busy || stops.length >= MAX_STOPS} onClick={onAdd}>{copy.add}</button>
    </section>
    <div className="explore-plan-footer">
      {remaining && <button type="button" className="explore-ai-action" disabled={busy || !named || !validScriptLength(plan.words)} onClick={generate}>
        <Sparkles size={16} aria-hidden />{generating ? copy.aiBusy : items.length ? copy.continueDrafts : copy.draftAll}
      </button>}
      {!named && <small>{copy.nameEachStop}</small>}
      {generating && <p role="status">{items.length} / {stops.length}</p>}
      <small>{copy.planPrivacy}</small>
      {error && <p role="alert">{error}</p>}
    </div>
    {items.length > 0 && <section className="explore-authored-stops">
      <h3>{copy.reviewDrafts}</h3>
      <p>{copy.reviewDraftsHelp}</p>
      {items.map((item, index) => {
        const stop = guide.stops[index];
        const full = stopTasks(stop).length >= MAX_TASKS;
        return <div key={item.id} className="explore-authored-stop">
          <h4>{index + 1}. {stop.title}</h4>
          {stop.text.trim() && <details><summary>{copy.currentScript}</summary><p dir="auto">{stop.text}</p></details>}
          <ManuscriptField script label={copy.scriptDraft} lang={guide.language} rows={4} maxLength={POST_FIELDS.text}
            value={item.text} onChange={e => edit(item.id, { text: e.target.value })} />
          <label className="explore-choice"><input type="checkbox" checked={item.useText} onChange={e => edit(item.id, { useText: e.target.checked })} />
            {stop.text.trim() ? copy.replaceScript : copy.applyScriptDraft}</label>
          <label>{tasks.kinds[item.kind]}<textarea rows={2} maxLength={POST_FIELDS.clue} value={item.task} dir="auto"
            onChange={e => edit(item.id, { task: e.target.value })} /></label>
          <label className="explore-choice"><input type="checkbox" disabled={full} checked={!full && item.useTask}
            onChange={e => edit(item.id, { useTask: e.target.checked })} />{copy.appendTask}</label>
        </div>;
      })}
      <button type="button" disabled={busy || !items.some(i => i.useText || i.useTask) ||
        items.some(i => (i.useText && !i.text.trim()) || (i.useTask && !i.task.trim()))} onClick={() => onApply(items)}>{copy.applyDrafts}</button>
    </section>}
  </div>;
}
