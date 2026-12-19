import { useId, type ChangeEventHandler } from "react";
import { useLocale } from "next-intl";
import { Clock3 } from "lucide-react";
import { countWords } from "@/lib/writingStation/levels";
import { narrationSeconds } from "@/lib/explore/manuscriptTiming";
import { manuscriptCopy } from "./manuscriptCopy";

export function NarrationTime({ words }: { words: number }) {
  const c = manuscriptCopy(useLocale());
  const seconds = narrationSeconds(words);
  if (!seconds) return <>—</>;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  const s = seconds % 60;
  const duration = [h && h + " " + c.hour, m && m + " min", s && s + " " + c.second].filter(Boolean).join(" ");
  return <span className="explore-narration-time" title={c.duration}>
    <Clock3 size={14} aria-hidden />{c.approx} {duration}
  </span>;
}

type CountProps = { value: string; limit: number; id?: string; className?: string; script?: boolean };

export function ManuscriptCount({ value, limit, id, className = "explore-text-count", script }: CountProps) {
  const locale = useLocale();
  const c = manuscriptCopy(locale);
  const words = countWords(value);
  return <small id={id} lang={locale} dir="auto" className={className} data-exceeded={value.length > limit}>
    <span>{words} {words === 1 ? c.word : c.words} · {value.length} / {limit} {c.characters}</span>
    {script && words > 0 && <NarrationTime words={words} />}
  </small>;
}

type FieldProps = {
  script?: boolean;
  label: string;
  value: string;
  maxLength: number;
  rows: number;
  lang?: string;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
};

export default function ManuscriptField({ label, value, maxLength, rows, lang, onChange, script }: FieldProps) {
  const id = useId();
  const locale = useLocale();
  return <label>
    <span className="explore-text-heading" lang={locale}>
      <span id={id}>{label}</span>
      <ManuscriptCount id={id + "-count"} value={value} limit={maxLength} script={script} />
    </span>
    <textarea aria-labelledby={id} aria-describedby={id + "-count"} lang={lang} dir="auto"
      rows={rows} maxLength={maxLength} value={value} onChange={onChange} />
  </label>;
}
