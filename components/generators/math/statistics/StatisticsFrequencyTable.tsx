"use client";

import { useId } from "react";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { getStatisticsCopy, type StatisticsDataset } from "@/lib/math/statistics/worksheet";

export default function StatisticsFrequencyTable({ dataset, language, entries, onChange, readOnly = false, blank = false, label, correctByEntry }: {
  correctByEntry?: boolean[];
  dataset: StatisticsDataset; language: string; entries?: string[]; onChange?: (entries: string[]) => void; readOnly?: boolean; blank?: boolean; label: string;
}) {
  const copy = getStatisticsCopy(language), common = getMeasurementCopy(language), id = useId();
  return <div className="statistics-table-wrap"><table className="statistics-table"><caption className="sr-only">{label}</caption>
    <thead><tr><th scope="col">{copy.value}</th>{dataset.values.map(value => <th key={value} scope="col">{value}</th>)}</tr></thead>
    <tbody><tr><th scope="row">{copy.frequency}</th>{dataset.values.map((value, i) => {
      const status = !blank && entries && correctByEntry ? !(entries[i] ?? "").trim() ? "unanswered" : correctByEntry[i] ? "correct" : "wrong" : undefined;
      const descriptionId = id + "-" + i;
      return <td key={value} data-entry-status={status}>{blank ? <span className="statistics-blank-cell" /> : entries ? <><input type="text" inputMode="numeric" autoComplete="off" maxLength={6} aria-label={`${label}: ${copy.frequency}, ${copy.value.toLowerCase()} ${value}`} aria-invalid={status === "wrong" ? true : undefined} aria-describedby={status ? descriptionId : undefined} value={entries[i] ?? ""} readOnly={readOnly} onChange={event => onChange?.(dataset.values.map((_, j) => i === j ? event.target.value : entries[j] ?? ""))} />{status ? <small id={descriptionId} className="statistics-entry-feedback">{status === "correct" ? common.correct : <>{status === "unanswered" ? common.unanswered : common.wrong}<br />{common.correctAnswer}: {dataset.frequencies[i]}</>}</small> : null}</> : dataset.frequencies[i]}</td>;
    })}</tr></tbody>
  </table></div>;
}
