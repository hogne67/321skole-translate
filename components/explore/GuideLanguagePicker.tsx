import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { tourLanguageName } from "@/lib/explore/languageNames";
import { LANGUAGES } from "@/lib/languages";
import type { ExploreCopy } from "./copy";

export default function GuideLanguagePicker({
  source, selected, copy, disabled, hasSavedTranslations, onToggle,
}: {
  source: string; selected: string[]; copy: ExploreCopy; disabled: boolean; hasSavedTranslations: boolean;
  onToggle: (code: string) => void;
}) {
  const [search, setSearch] = useState("");
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const labelId = useId();
  const query = search.trim().toLowerCase();
  const options = LANGUAGES.filter(({ code, label }) =>
    code !== source && (label.toLowerCase().includes(query) || code.toLowerCase().startsWith(query)));
  const chosen = new Set(selected);

  return <details className="explore-guide-language-picker" ref={details} onKeyDown={event => {
    if (event.key !== "Escape" || !details.current?.open) return;
    event.stopPropagation();
    details.current.open = false;
    summary.current?.focus();
  }}>
    <summary ref={summary} id={labelId} aria-disabled={disabled || undefined}
      onClick={event => { if (disabled) event.preventDefault(); }}>
      <span>{copy.guideTranslations}{selected.length > 0 && ` (${selected.length})`}</span>
      <ChevronDown size={16} aria-hidden="true" />
    </summary>
    <div className="explore-guide-language-picker-body">
      <input type="search" value={search} onChange={event => setSearch(event.target.value)}
        placeholder={copy.searchLanguages} aria-label={copy.searchLanguages} disabled={disabled} />
      <div className="explore-guide-language-options" role="group" aria-labelledby={labelId}>
        {options.map(({ code }) => <label className="explore-choice" key={code}>
          <input type="checkbox" checked={chosen.has(code)} disabled={disabled} onChange={() => onToggle(code)} />
          <span className="tour-language-name">{tourLanguageName(code)}</span>
        </label>)}
      </div>
      {!options.length && <p className="explore-language-caption" role="status">{copy.noLanguagesFound}</p>}
      {hasSavedTranslations && <p className="explore-language-caption">{copy.savedLanguagesKept}</p>}
    </div>
  </details>;
}
