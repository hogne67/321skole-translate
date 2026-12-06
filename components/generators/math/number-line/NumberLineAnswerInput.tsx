"use client";
import { useId } from "react";
import { getNumberLineCopy, numberLineAnswerParts, type NumberLineAnswer } from "@/lib/math/number-line/worksheet";

export default function NumberLineAnswerInput({ answer, language, label, readOnly, invalid, describedBy, onChange, decimalPlaces = 8 }: {
  answer: NumberLineAnswer; language: string; label: string; readOnly: boolean; invalid: boolean; describedBy?: string; onChange: (answer: NumberLineAnswer) => void; decimalPlaces?: 6 | 8;
}) {
  const id = useId(), copy = getNumberLineCopy(language);
  const format = answer.format ?? (/[.,]/.test(answer.value) ? "decimal" : "fraction");
  const parts = numberLineAnswerParts(answer, format, language, decimalPlaces);
  const props = { type: "text", readOnly, autoComplete: "off", maxLength: 40, "aria-invalid": invalid || undefined, "aria-describedby": [describedBy, parts.rounded ? `${id}-rounded` : undefined].filter(Boolean).join(" ") || undefined } as const;
  return <div className="number-line-answer-input" role="group" aria-label={label}>
    {!readOnly ? <div className="number-line-format" role="group" aria-label={`${label}: ${copy.answerFormat}`}>{(["fraction", "decimal"] as const).map(mode => <button type="button" key={mode} aria-pressed={mode === format} onClick={() => onChange({ ...answer, format: mode })}>{copy[mode === "fraction" ? "fractionAnswer" : "decimalAnswer"]}</button>)}</div> : null}
    {format === "fraction" ? <div className="number-line-fraction-input">
      <label htmlFor={`${id}-numerator`}>{copy.numerator}<input {...props} id={`${id}-numerator`} inputMode="text" aria-label={`${label}: ${copy.numerator}`} value={parts.numerator} onChange={e => onChange({ format, value: !e.target.value && !parts.denominator ? "" : `${e.target.value}/${parts.denominator}` })} /></label>
      <span className="number-line-fraction-bar" aria-hidden="true" />
      <label htmlFor={`${id}-denominator`}><input {...props} id={`${id}-denominator`} inputMode="numeric" aria-label={`${label}: ${copy.denominator}`} value={parts.denominator} onChange={e => onChange({ format, value: !parts.numerator && !e.target.value ? "" : `${parts.numerator}/${e.target.value}` })} />{copy.denominator}</label>
    </div> : <label className="number-line-decimal-input" htmlFor={`${id}-decimal`}>{copy.decimalAnswer}<input {...props} id={`${id}-decimal`} inputMode="text" aria-label={`${label}: ${copy.decimalAnswer}`} value={parts.decimal} onChange={e => onChange({ format, value: e.target.value })} /></label>}
    {parts.rounded ? <small id={`${id}-rounded`}>{copy.roundedAnswer}</small> : null}
  </div>;
}

export function NumberLineText({ text, language }: { text: string; language: string }) {
  const copy = getNumberLineCopy(language);
  return <>{text.split(/([+−-]?\d+\s*\/\s*[+-]?\d+)/g).map((part, index) => {
    const fraction = /^([+−-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(part);
    return fraction ? <span className="number-line-fraction" key={index} role="img" aria-label={`${fraction[1]} ${copy.over} ${fraction[2]}`}><span aria-hidden="true">{fraction[1]}</span><span aria-hidden="true">{fraction[2]}</span></span> : part;
  })}</>;
}
