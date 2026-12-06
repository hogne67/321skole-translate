"use client";
import { useId } from "react";
import { getProbabilityCopy } from "@/lib/math/probability/copy";
import { PROBABILITY_ANSWER_FORMATS, probabilityAnswerFormat, probabilityAnswerParts, type ProbabilityAnswerFormat } from "@/lib/math/probability/answerFormat";

export default function ProbabilityAnswerInput({ value, format, onChange, language, label, readOnly, invalid, describedBy }: {
  value: string; format?: ProbabilityAnswerFormat; onChange: (value: string, format: ProbabilityAnswerFormat) => void;
  language: string; label: string; readOnly: boolean; invalid?: boolean; describedBy?: string;
}) {
  const id = useId(), c = getProbabilityCopy(language), selected = probabilityAnswerFormat(value, format);
  const parts = probabilityAnswerParts(value, selected);
  const attributes = { type: "text", autoComplete: "off", readOnly, "aria-invalid": invalid || undefined, "aria-describedby": describedBy, maxLength: 40 } as const;
  return <div className="probability-answer-input" role="group" aria-label={label}>
    {!readOnly ? <div className="probability-format" role="group" aria-label={`${label}: ${c.answerFormat}`}>
      {PROBABILITY_ANSWER_FORMATS.map(mode => <button type="button" key={mode} aria-pressed={selected === mode} onClick={() => onChange(value, mode)}>{c[mode]}</button>)}
    </div> : null}
    {selected === "fraction" ? <div className="probability-fraction-input">
      <label htmlFor={`${id}-numerator`}>{c.numerator}<input {...attributes} id={`${id}-numerator`} inputMode="numeric" aria-label={`${label}: ${c.numerator}`} value={parts.numerator} onChange={e => onChange(!e.target.value && !parts.denominator ? "" : `${e.target.value}/${parts.denominator}`, selected)} /></label>
      <span className="probability-fraction-bar" aria-hidden="true" />
      <label htmlFor={`${id}-denominator`}><input {...attributes} id={`${id}-denominator`} inputMode="numeric" aria-label={`${label}: ${c.denominator}`} value={parts.denominator} onChange={e => onChange(!parts.numerator && !e.target.value ? "" : `${parts.numerator}/${e.target.value}`, selected)} />{c.denominator}</label>
    </div> : <label className="probability-scalar"><span>{c[selected]}</span><span><input {...attributes} inputMode="decimal" aria-label={`${label}: ${c[selected]}`} value={parts.scalar} onChange={e => onChange(e.target.value ? e.target.value.replace(/\s*%$/, "") + (selected === "percent" ? "%" : "") : "", selected)} />{selected === "percent" ? <span aria-hidden="true">%</span> : null}</span></label>}
  </div>;
}

export function ProbabilityAnswerText({ text, language }: { text: string; language: string }) {
  const c = getProbabilityCopy(language);
  return <>{text.split(/(\d+\s*\/\s*\d+)/g).map((part, i) => {
    const fraction = /^(\d+)\s*\/\s*(\d+)$/.exec(part);
    return fraction ? <span key={i} className="probability-fraction" role="img" aria-label={`${fraction[1]} ${c.over} ${fraction[2]}`}><span aria-hidden="true">{fraction[1]}</span><span aria-hidden="true">{fraction[2]}</span></span> : part;
  })}</>;
}
