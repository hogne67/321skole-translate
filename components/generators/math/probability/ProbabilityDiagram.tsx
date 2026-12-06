import { getProbabilityCopy, probabilityLabels, probabilityTotal, type ProbabilityExperiment, type ProbabilityTask } from "@/lib/math/probability/worksheet";
function Experiment({ experiment, language, label }: { experiment: ProbabilityExperiment; language: string; label?: string }) {
  const c = getProbabilityCopy(language), labels = probabilityLabels(experiment, language);
  const items = experiment.counts.flatMap((count, i) => Array.from({ length: count }, (_, index) => ({ i, index })));
  const symbols = experiment.kind === "die" ? labels : experiment.kind === "coin" ? labels : c.symbols;
  if (experiment.kind === "spinner") {
    const total = probabilityTotal(experiment);
    return <figure className="probability-experiment"><figcaption>{label} {c.spinner}</figcaption><svg viewBox="0 0 160 130" role="img" aria-label={`${c.spinner}: ${experiment.counts.map((n, i) => `${labels[i]} ${n}`).join(", ")}`}>
      {items.map(({ i }, k) => {
        const a = k * 2 * Math.PI / total - Math.PI / 2, b = (k + 1) * 2 * Math.PI / total - Math.PI / 2, mid = (a + b) / 2;
        return <g key={k}><path d={`M80 63L${80 + 55 * Math.cos(a)} ${63 + 55 * Math.sin(a)}A55 55 0 0 1 ${80 + 55 * Math.cos(b)} ${63 + 55 * Math.sin(b)}Z`} fill={["#fee2e2", "#dbeafe", "#d1fae5"][i]} stroke="#334155" /><text x={80 + 36 * Math.cos(mid)} y={67 + 36 * Math.sin(mid)} textAnchor="middle">{symbols[i]}</text></g>;
      })}<path d="M80 0L74 13H86Z" fill="#0f172a" /></svg><div className="probability-legend">{labels.map((name, i) => <span key={name}>{symbols[i]} = {name}</span>)}</div></figure>;
  }
  return <figure className="probability-experiment"><figcaption>{label} {experiment.kind === "bag" ? c.bag : experiment.kind === "die" ? c.die : c.coinName}</figcaption><div className="probability-tokens" role="img" aria-label={experiment.counts.map((n, i) => `${labels[i]}: ${n}`).join(", ")}>{items.map(({ i, index }) => <span key={`${i}-${index}`} className={`probability-token probability-token-${i % 3}`}>{symbols[i]}{experiment.kind === "bag" ? <sub>{index + 1}</sub> : null}</span>)}</div>{experiment.kind === "bag" ? <div className="probability-legend">{labels.map((name, i) => <span key={name}>{symbols[i]} = {name}</span>)}</div> : null}</figure>;
}
export default function ProbabilityDiagram({ task, language }: { task: ProbabilityTask; language: string }) {
  const c = getProbabilityCopy(language), labels = probabilityLabels(task.experiment, language);
  if (task.type === "compound" && task.experiment.kind !== "bag") return <div className="probability-outcomes"><table aria-label={c.total}><caption>{c.first} ↓ · {c.second} →</caption><thead><tr><th scope="col">{task.experiment.kind === "die" ? c.sum : ""}</th>{labels.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{labels.map((first, i) => <tr key={first}><th scope="row">{first}</th>{labels.map((second, j) => <td key={second}>{task.experiment.kind === "die" ? i + j + 2 : `${first} / ${second}`}</td>)}</tr>)}</tbody></table><p>{c.tableHint}</p></div>;
  return <div className="probability-diagrams"><Experiment experiment={task.experiment} language={language} label={task.type === "compare" ? "A" : undefined} />{task.other ? <Experiment experiment={task.other} language={language} label="B" /> : null}</div>;
}
