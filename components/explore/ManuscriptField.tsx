import { useId, type ChangeEventHandler } from "react";
import { useLocale } from "next-intl";
import { Clock3 } from "lucide-react";
import { countWords } from "@/lib/writingStation/levels";
import { narrationSeconds } from "@/lib/explore/manuscriptTiming";
import { manuscriptCopy } from "./manuscriptCopy";
import { useAudioDurations } from "./AudioTiming";

export function durationText(value: number, locale: string) {
  const c = manuscriptCopy(locale);
  const seconds = Math.round(value);
  if (!seconds) return value > 0 ? "< 1 " + c.second : "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  const s = seconds % 60;
  return [h && h + " " + c.hour, m && m + " min", s && s + " " + c.second].filter(Boolean).join(" ");
}

export function NarrationTime({ seconds, estimate, post }: { seconds: number; estimate: boolean; post?: boolean }) {
  const locale = useLocale();
  const c = manuscriptCopy(locale);
  if (!seconds) return <>—</>;
  const prefix = estimate ? c.approx + " " : post ? c.track + " " : "";
  return <span className="explore-narration-time" data-timing={estimate ? "estimate" : "actual"}
    title={estimate ? c.duration : c.audioTime}>
    <Clock3 size={14} aria-hidden />{prefix}{durationText(seconds, locale)}
  </span>;
}

type CountProps = { value: string; limit: number; id?: string; className?: string; script?: boolean; audio?: string };

export function ManuscriptCount({ value, limit, id, className = "explore-text-count", script, audio }: CountProps) {
  const locale = useLocale();
  const c = manuscriptCopy(locale);
  const words = countWords(value);
  const durations = useAudioDurations();
  const measured = audio ? durations.get(audio) : null;
  return <small id={id} lang={locale} dir="auto" className={className} data-exceeded={value.length > limit}>
    <span>{words} {words === 1 ? c.word : c.words} · {value.length} / {limit} {c.characters}</span>
    {audio && measured === undefined && <span>{c.measuring}</span>}
    {audio && measured === null && <span>{c.unknown}</span>}
    {script && measured !== undefined && (measured !== null || words > 0) &&
      <NarrationTime post estimate={measured === null} seconds={measured ?? narrationSeconds(words)} />}
  </small>;
}

type FieldProps = {
  script?: boolean;
  audio?: string;
  label: string;
  value: string;
  maxLength: number;
  rows: number;
  lang?: string;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
};

export default function ManuscriptField({ label, value, maxLength, rows, lang, onChange, script, audio }: FieldProps) {
  const id = useId();
  const locale = useLocale();
  return <label>
    <span className="explore-text-heading" lang={locale}>
      <span id={id}>{label}</span>
      <ManuscriptCount id={id + "-count"} value={value} limit={maxLength} script={script} audio={audio} />
    </span>
    <textarea aria-labelledby={id} aria-describedby={id + "-count"} lang={lang} dir="auto"
      rows={rows} maxLength={maxLength} value={value} onChange={onChange} />
  </label>;
}
