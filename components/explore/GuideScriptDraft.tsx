import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import ManuscriptField from "./ManuscriptField";
import { POST_FIELDS } from "@/lib/explore/localization";
import { MAX_STOP_LOCATION, type ExploreCategory } from "@/lib/explore/generation";
import type { ExploreCopy } from "./copy";

export default function GuideScriptDraft({
  copy, focus, onFocus, titled, busy, generating, wordCount, place, categories, level, error, onGenerate, onApply,
}: {
  focus: string; onFocus: (value: string) => void;
  copy: ExploreCopy; titled: boolean; busy: boolean; generating: boolean; wordCount: number; error: string;
  place: string; categories: ExploreCategory[]; level: string;
  onGenerate: (focus: string, stopLocation: string) => Promise<string | null>; onApply: (text: string) => void;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const [draft, setDraft] = useState("");
  const [stopLocation, setStopLocation] = useState("");
  const context = [place.trim(), ...categories.map(category => copy.categoryLabels[category]),
    level, `${copy.planWords} ${wordCount}`].filter(Boolean).join(" · ");

  async function generate() {
    const text = await onGenerate(focus, stopLocation);
    if (text) setDraft(text);
  }

  return <details className="explore-script-draft" ref={details}>
    <summary><Sparkles size={15} aria-hidden="true" />{copy.generateText}</summary>
    <div className="explore-script-draft-body">
      <p className="explore-language-caption">{titled
        ? <>{context}. {copy.planPrivacy}</>
        : copy.scriptTitleRequired}</p>
      <label>{copy.scriptLocation}
        <input value={stopLocation} maxLength={MAX_STOP_LOCATION} onChange={event => setStopLocation(event.target.value)} />
      </label>
      <label>{copy.stopFacts}
        <textarea rows={2} maxLength={650} value={focus} onChange={event => onFocus(event.target.value)} />
      </label>
      <div className="explore-actions">
        <button type="button" className="explore-ai-action" disabled={busy || !titled} onClick={generate}>
          {generating ? copy.aiBusy : copy.createScriptDraft}
        </button>
      </div>
      {error && <p className="explore-language-feedback" role="alert">{error}</p>}
      {draft && <>
        <ManuscriptField script label={copy.scriptDraft} rows={5} maxLength={POST_FIELDS.text}
          value={draft} onChange={event => setDraft(event.target.value)} />
        <p className="explore-language-caption">{copy.planReview}</p>
        <div className="explore-actions">
          <button type="button" disabled={busy || !draft.trim()} onClick={() => {
            onApply(draft.trim());
            setDraft("");
            if (details.current) details.current.open = false;
          }}>{copy.applyScriptDraft}</button>
        </div>
      </>}
    </div>
  </details>;
}
