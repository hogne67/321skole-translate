import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { POST_FIELDS } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";

export default function GuideScriptDraft({
  copy, titled, busy, generating, wordCount, error, onGenerate, onApply,
}: {
  copy: ExploreCopy; titled: boolean; busy: boolean; generating: boolean; wordCount: number; error: string;
  onGenerate: (focus: string) => Promise<string | null>; onApply: (text: string) => void;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const [focus, setFocus] = useState("");
  const [draft, setDraft] = useState("");

  async function generate() {
    const text = await onGenerate(focus);
    if (text) setDraft(text);
  }

  return <details className="explore-script-draft" ref={details}>
    <summary><Sparkles size={15} aria-hidden="true" />{copy.generateText}</summary>
    <div className="explore-script-draft-body">
      <p className="explore-language-caption">{titled
        ? <>{copy.scriptContext} · {copy.planWords} {wordCount}. {copy.planPrivacy}</>
        : copy.scriptTitleRequired}</p>
      <label>{copy.scriptFocus}
        <textarea rows={2} maxLength={650} value={focus} onChange={event => setFocus(event.target.value)} />
      </label>
      <div className="explore-actions">
        <button type="button" className="explore-ai-action" disabled={busy || !titled} onClick={generate}>
          {generating ? copy.aiBusy : copy.createScriptDraft}
        </button>
      </div>
      {error && <p className="explore-language-feedback" role="alert">{error}</p>}
      {draft && <>
        <label>{copy.scriptDraft}
          <textarea rows={5} maxLength={POST_FIELDS.text} dir="auto" value={draft} onChange={event => setDraft(event.target.value)} />
        </label>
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
