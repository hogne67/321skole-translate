"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { FUNCTIONS_LEVELS, FUNCTIONS_MODES, DEFAULT_FUNCTIONS_SETTINGS, getFunctionsCopy, normalizeFunctionsSettings, sanitizeFunctionsWorksheet, type FunctionsLevel, type FunctionsMode, type FunctionsSettings, type FunctionsWorksheet } from "@/lib/math/functions/worksheet";
import { FUNCTIONS_MAX_TASK_COUNT, functionsFullPageCounts, functionsPageCapacity } from "@/lib/math/functions/printLayout";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import MathGeneratorBackLink from "../MathGeneratorBackLink";
import MathGeneratorActions from "../MathGeneratorActions";
import MathSpacePicker from "../MathSpacePicker";
import { useMathWorksheetSave } from "../useMathWorksheetSave";
import { useSavedMathWorksheet } from "../useSavedMathWorksheet";
import FunctionsWorksheetView from "./FunctionsWorksheetView";

export default function FunctionsGenerator() {
  const locale = useLocale(), c = getFunctionsCopy(locale), common = getMeasurementCopy(locale);
  const [settings, setSettings] = useState<FunctionsSettings>({ ...DEFAULT_FUNCTIONS_SETTINGS });
  const [countMode, setCountMode] = useState<"pages" | "custom">("pages"), [worksheet, setWorksheet] = useState<FunctionsWorksheet | null>(null);
  const [showAnswerKey, setShowAnswerKey] = useState(false), [language, setLanguage] = useState(locale), [generating, setGenerating] = useState(false), [error, setError] = useState("");
  const persistence = useMathWorksheetSave({ worksheet: worksheet ? { ...worksheet, showAnswerKey } : null, endpoint: "/api/producer/save-functions-worksheet", language: locale });
  const restored = useSavedMathWorksheet(locale, (data, id) => {
    const result = sanitizeFunctionsWorksheet(data.mathWorksheet);
    if (!result) return false;
    setWorksheet(result); setSettings(result.settings); setShowAnswerKey(result.showAnswerKey); setLanguage(result.language);
    setCountMode(functionsFullPageCounts(result.settings.taskType).includes(result.tasks.length) ? "pages" : "custom");
    persistence.rememberSaved(id, result); return true;
  });
  const busy = generating || persistence.saving || restored.loading, capacity = functionsPageCapacity(settings.taskType), counts = functionsFullPageCounts(settings.taskType);
  function change(next: Partial<FunctionsSettings>) {
    setSettings(current => {
      const merged = { ...current, ...next };
      if (next.taskType && countMode === "pages") { const index = functionsFullPageCounts(current.taskType).indexOf(current.taskCount); merged.taskCount = functionsFullPageCounts(next.taskType)[Math.max(0, index)] ?? functionsFullPageCounts(next.taskType)[0]; }
      return merged;
    });
    setWorksheet(null); setError("");
  }
  let validation = ""; try { normalizeFunctionsSettings(settings); } catch { validation = c.invalid; }
  async function generate() {
    setGenerating(true); setError("");
    try {
      const response = await fetch("/api/generate-functions-worksheet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings, language, showAnswerKey }) });
      const data = await response.json(), result = sanitizeFunctionsWorksheet(data.worksheet);
      if (!response.ok || !result) throw Error(common.failed);
      setWorksheet(result);
    } catch (error) { setError(error instanceof Error ? error.message : common.failed); }
    finally { setGenerating(false); }
  }
  return <main className="length-generator"><div className="length-layout"><aside className="length-controls"><MathGeneratorBackLink /><h1>{c.title}</h1><p>{c.subtitle}</p>
    <label className="length-field">{c.taskType}<select value={settings.taskType} disabled={busy} onChange={e => change({ taskType: e.target.value as FunctionsMode })}>{FUNCTIONS_MODES.map(mode => <option key={mode} value={mode}>{c[mode]}</option>)}</select></label>
    <label className="length-field">{c.level}<select value={settings.level} disabled={busy} onChange={e => change({ level: e.target.value as FunctionsLevel })}>{FUNCTIONS_LEVELS.map(level => <option key={level} value={level}>{c[level]}</option>)}</select></label>
    <label className="length-field">{common.pageCount}<select disabled={busy} aria-describedby="functions-page-hint" value={countMode === "custom" ? "custom" : settings.taskCount} onChange={e => { if (e.target.value === "custom") setCountMode("custom"); else { setCountMode("pages"); change({ taskCount: Number(e.target.value) }); } }}>{counts.map((count, i) => <option key={count} value={count}>{common.pageOption.replace("{pages}", String(i + 1)).replace("{tasks}", String(count))}</option>)}<option value="custom">{common.customCount}</option></select></label>
    {countMode === "custom" ? <label className="length-field">{common.count}<input type="number" min={1} max={FUNCTIONS_MAX_TASK_COUNT} value={Number.isNaN(settings.taskCount) ? "" : settings.taskCount} disabled={busy} onChange={e => change({ taskCount: e.target.valueAsNumber })} /></label> : null}
    <p id="functions-page-hint">{c.pageHint.replace("{first}", String(capacity.first)).replace("{following}", String(capacity.following))}</p>
    <label className="length-toggle"><input type="checkbox" checked={settings.showSupport} disabled={busy} onChange={e => change({ showSupport: e.target.checked })} />{c.support}</label>
    <label className="length-toggle"><input type="checkbox" checked={showAnswerKey} disabled={busy} onChange={e => setShowAnswerKey(e.target.checked)} />{common.key}</label>
    {validation ? <p role="status" className="length-error">{validation}</p> : null}
    <MathGeneratorActions language={locale} generating={generating} saving={persistence.saving} loading={restored.loading} canGenerate={!validation} hasWorksheet={!!worksheet} onGenerate={() => { void generate(); }} onSave={() => { void persistence.save(); }} onShare={() => { void persistence.save(true); }} />
    {error || persistence.error || restored.error ? <p role="alert" className="length-error">{error || persistence.error || restored.error}</p> : null}
    {persistence.success ? <p role="status" className="length-success">{persistence.success}</p> : null}
    {persistence.savedId ? <Link href={`/${locale}/content`}>{common.openContent}</Link> : null}
  </aside><section className="length-preview" aria-label={common.worksheet}>{worksheet ? <FunctionsWorksheetView worksheet={{ ...worksheet, showAnswerKey }} printMode /> : <div className="length-empty"><h2>{c.empty}</h2></div>}</section></div>
    {persistence.sharing && persistence.savedId && worksheet ? <MathSpacePicker worksheetId={persistence.savedId} title={worksheet.title} language={worksheet.language} onClose={() => persistence.setSharing(false)} onShared={persistence.shared} /> : null}
  </main>;
}
