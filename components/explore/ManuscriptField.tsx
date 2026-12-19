import { useId, type ChangeEventHandler } from "react";
import { useLocale } from "next-intl";
import { countWords } from "@/lib/writingStation/levels";
import { manuscriptCopy } from "./manuscriptCopy";

type CountProps = { value: string; limit: number; id?: string; className?: string };

export function ManuscriptCount({ value, limit, id, className = "explore-text-count" }: CountProps) {
  const locale = useLocale();
  const c = manuscriptCopy(locale);
  const words = countWords(value);
  return <small id={id} lang={locale} dir="auto" className={className} data-exceeded={value.length > limit}>
    {words} {words === 1 ? c.word : c.words} · {value.length} / {limit} {c.characters}
  </small>;
}

type FieldProps = {
  label: string;
  value: string;
  maxLength: number;
  rows: number;
  lang?: string;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
};

export default function ManuscriptField({ label, value, maxLength, rows, lang, onChange }: FieldProps) {
  const id = useId();
  const locale = useLocale();
  return <label>
    <span className="explore-text-heading" lang={locale}>
      <span id={id}>{label}</span>
      <ManuscriptCount id={id + "-count"} value={value} limit={maxLength} />
    </span>
    <textarea aria-labelledby={id} aria-describedby={id + "-count"} lang={lang} dir="auto"
      rows={rows} maxLength={maxLength} value={value} onChange={onChange} />
  </label>;
}
