import { useId } from "react";
import { Check, Sparkles } from "lucide-react";
import { GUIDE_LEVELS, type Guide } from "@/lib/explore/guide";
import {
  EXPLORE_CATEGORIES, MAX_KNOWN_STOPS_TEXT, MAX_SCRIPT_WORDS, MAX_SUGGESTED_STOPS, MIN_SCRIPT_WORDS,
  readKnownStops, validScriptLength,
  type ExplorePlan, type GeneratedStop,
} from "@/lib/explore/generation";
import type { ExploreCopy } from "./copy";

export type RouteSuggestion = GeneratedStop & { id: string; selected: boolean };

export default function GuideRoutePlanning({
  plan, level, capacity, suggestions, requestedCount, busy, generating, copy,
  onPlan, onLevel, onGenerate, onToggle, onAdd,
}: {
  plan: ExplorePlan; level: Guide["level"]; capacity: number; suggestions: RouteSuggestion[];
  requestedCount: number; busy: boolean; generating: boolean; copy: ExploreCopy;
  onPlan: (patch: Partial<ExplorePlan>) => void; onLevel: (level: Guide["level"]) => void;
  onGenerate: (count: number) => void; onToggle: (id: string) => void; onAdd: () => void;
}) {
  const categoryId = useId();
  const resultId = useId();
  const limit = Math.min(MAX_SUGGESTED_STOPS, capacity);
  const count = Math.min(plan.count, limit);
  const selected = suggestions.filter(item => item.selected).length;
  const knownStopsValid = readKnownStops(plan.knownStops) !== null;
  const knownStopsHelp = useId();
  const resultMessage = requestedCount === 0 || suggestions.length === requestedCount ? ""
    : suggestions.length === 0 ? copy.planNoMatches
      : copy.planFewer.replace("{found}", String(suggestions.length)).replace("{requested}", String(requestedCount));

  return <div className="explore-planning">
    <div className="explore-plan-brief">
      <p className="explore-language-caption">{copy.planAbout}</p>
      <label>{copy.planPlace}
        <input value={plan.place} maxLength={140} required placeholder={copy.planPlaceExample}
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
        <label>{copy.planCount}
          <select value={count} disabled={!limit} onChange={event => onPlan({ count: Number(event.target.value) })}>
            {!limit && <option value={0}>0</option>}
            {Array.from({ length: limit }, (_, index) => index + 1).map(value => <option key={value}>{value}</option>)}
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
      <label>{copy.planKnownStops}
        <textarea rows={2} maxLength={MAX_KNOWN_STOPS_TEXT} value={plan.knownStops}
          aria-invalid={!knownStopsValid} aria-describedby={knownStopsHelp} placeholder={copy.planKnownStopsExample}
          onChange={event => onPlan({ knownStops: event.target.value })} />
        <small className="explore-language-caption" id={knownStopsHelp}>{copy.planKnownStopsHelp}</small>
      </label>
      {!limit && <p className="explore-language-caption">{copy.planFull}</p>}
      <div className="explore-plan-footer">
        <button type="button" className="explore-ai-action" disabled={busy || !plan.place.trim() || !count || !knownStopsValid || !validScriptLength(plan.words)}
          onClick={() => onGenerate(count)}>
          <Sparkles size={16} aria-hidden="true" />{generating ? copy.aiBusy : copy.ai}
        </button>
        <small>{copy.planPrivacy}</small>
      </div>
    </div>
    <p className="explore-language-feedback" role="status" hidden={!resultMessage}>{resultMessage}</p>
    {suggestions.length > 0 && <section className="explore-plan-results" aria-labelledby={resultId}>
      <h3 id={resultId}>{copy.planResults}</h3>
      <p className="explore-language-caption">{copy.planReview}</p>
      <ol>
        {suggestions.map((item, index) => <li key={item.id} data-selected={item.selected}>
          <label className="explore-choice">
            <input type="checkbox" checked={item.selected} onChange={() => onToggle(item.id)} />
            <span>{index + 1}. {item.title}</span>
          </label>
          <p dir="auto">{item.text}</p>
          {item.clue && <p className="explore-language-caption" dir="auto">{copy.clue} · {item.clue}</p>}
        </li>)}
      </ol>
      <button type="button" disabled={busy || selected < 1 || selected > capacity} onClick={onAdd}>
        {copy.planAdd} ({selected})
      </button>
    </section>}
  </div>;
}
