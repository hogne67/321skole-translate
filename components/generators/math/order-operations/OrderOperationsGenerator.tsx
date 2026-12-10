"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ORDER_OPERATIONS_LEVELS, ORDER_OPERATIONS_MODES, DEFAULT_ORDER_OPERATIONS_SETTINGS, getOrderOperationsCopy, normalizeOrderOperationsSettings, sanitizeOrderOperationsWorksheet, type OrderOperationsLevel, type OrderOperationsMode, type OrderOperationsSettings, type OrderOperationsWorksheet } from "@/lib/math/order-operations/worksheet";
import { ORDER_OPERATIONS_MAX_TASK_COUNT, orderOperationsFullPageCounts, orderOperationsPageCapacity } from "@/lib/math/order-operations/printLayout";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import MathGeneratorBackLink from "../MathGeneratorBackLink";
import MathGeneratorActions from "../MathGeneratorActions";
import MathSpacePicker from "../MathSpacePicker";
import { useMathWorksheetSave } from "../useMathWorksheetSave";
import { useSavedMathWorksheet } from "../useSavedMathWorksheet";
import OrderOperationsWorksheetView from "./OrderOperationsWorksheetView";

export default function OrderOperationsGenerator() {
  const locale = useLocale(), c = getOrderOperationsCopy(locale), common = getMeasurementCopy(locale);
  const [settings, setSettings] = useState<OrderOperationsSettings>({ ...DEFAULT_ORDER_OPERATIONS_SETTINGS });
  const [countMode, setCountMode] = useState<"pages" | "custom">("pages"), [worksheet, setWorksheet] = useState<OrderOperationsWorksheet | null>(null);
  const [showAnswerKey, setShowAnswerKey] = useState(false), [language, setLanguage] = useState(locale), [generating, setGenerating] = useState(false), [error, setError] = useState("");
  const persistence = useMathWorksheetSave({ worksheet: worksheet ? { ...worksheet, showAnswerKey } : null, endpoint: "/api/producer/save-order-operations-worksheet", language: locale });
  const restored = useSavedMathWorksheet(locale, (data, id) => {
    const result = sanitizeOrderOperationsWorksheet(data.mathWorksheet);
    if (!result) return false;
    setWorksheet(result); setSettings(result.settings); setShowAnswerKey(result.showAnswerKey); setLanguage(result.language);
    setCountMode(orderOperationsFullPageCounts(result.settings.taskType).includes(result.tasks.length) ? "pages" : "custom");
    persistence.rememberSaved(id, result); return true;
  });
  const busy = generating || persistence.saving || restored.loading, capacity = orderOperationsPageCapacity(settings.taskType), counts = orderOperationsFullPageCounts(settings.taskType);
  function change(next: Partial<OrderOperationsSettings>) {
    setSettings(current => {
      const merged = { ...current, ...next };
      if (next.taskType && countMode === "pages") { const index = orderOperationsFullPageCounts(current.taskType).indexOf(current.taskCount); merged.taskCount = orderOperationsFullPageCounts(next.taskType)[Math.max(0, index)] ?? orderOperationsFullPageCounts(next.taskType)[0]; }
      return merged;
    });
    setWorksheet(null); setError("");
  }
  let validation = ""; try { normalizeOrderOperationsSettings(settings); } catch { validation = c.invalid; }
  async function generate() {
    setGenerating(true); setError("");
    try {
      const response = await fetch("/api/generate-order-operations-worksheet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings, language, showAnswerKey }) });
      const data = await response.json(), result = sanitizeOrderOperationsWorksheet(data.worksheet);
      if (!response.ok || !result) throw Error(common.failed);
      setWorksheet(result);
    } catch (error) { setError(error instanceof Error ? error.message : common.failed); }
    finally { setGenerating(false); }
  }
  return <main className="length-generator"><div className="length-layout"><aside className="length-controls"><MathGeneratorBackLink /><h1>{c.title}</h1><p>{c.subtitle}</p>
    <label className="length-field">{c.taskType}<select value={settings.taskType} disabled={busy} onChange={e => change({ taskType: e.target.value as OrderOperationsMode })}>{ORDER_OPERATIONS_MODES.map(mode => <option key={mode} value={mode}>{c[mode]}</option>)}</select></label>
    <label className="length-field">{c.level}<select value={settings.level} disabled={busy} onChange={e => change({ level: e.target.value as OrderOperationsLevel })}>{ORDER_OPERATIONS_LEVELS.map(level => <option key={level} value={level}>{c[level]}</option>)}</select></label>
    <label className="length-field">{common.pageCount}<select disabled={busy} aria-describedby="orderOperations-page-hint" value={countMode === "custom" ? "custom" : settings.taskCount} onChange={e => { if (e.target.value === "custom") setCountMode("custom"); else { setCountMode("pages"); change({ taskCount: Number(e.target.value) }); } }}>{counts.map((count, i) => <option key={count} value={count}>{common.pageOption.replace("{pages}", String(i + 1)).replace("{tasks}", String(count))}</option>)}<option value="custom">{common.customCount}</option></select></label>
    {countMode === "custom" ? <label className="length-field">{common.count}<input type="number" min={1} max={ORDER_OPERATIONS_MAX_TASK_COUNT} value={Number.isNaN(settings.taskCount) ? "" : settings.taskCount} disabled={busy} onChange={e => change({ taskCount: e.target.valueAsNumber })} /></label> : null}
    <p id="orderOperations-page-hint">{c.pageHint.replace("{first}", String(capacity.first)).replace("{following}", String(capacity.following))}</p>
    <label className="length-toggle"><input type="checkbox" checked={settings.showSupport} disabled={busy} onChange={e => change({ showSupport: e.target.checked })} />{c.support}</label>
    <label className="length-toggle"><input type="checkbox" checked={showAnswerKey} disabled={busy} onChange={e => setShowAnswerKey(e.target.checked)} />{common.key}</label>
    {validation ? <p role="status" className="length-error">{validation}</p> : null}
    <MathGeneratorActions language={locale} generating={generating} saving={persistence.saving} loading={restored.loading} canGenerate={!validation} hasWorksheet={!!worksheet} onGenerate={() => { void generate(); }} onSave={() => { void persistence.save(); }} onShare={() => { void persistence.save(true); }} />
    {error || persistence.error || restored.error ? <p role="alert" className="length-error">{error || persistence.error || restored.error}</p> : null}
    {persistence.success ? <p role="status" className="length-success">{persistence.success}</p> : null}
    {persistence.savedId ? <Link href={`/${locale}/content`}>{common.openContent}</Link> : null}
  </aside><section className="length-preview" aria-label={common.worksheet}>{worksheet ? <OrderOperationsWorksheetView worksheet={{ ...worksheet, showAnswerKey }} printMode /> : <div className="length-empty"><h2>{c.empty}</h2></div>}</section></div>
    {persistence.sharing && persistence.savedId && worksheet ? <MathSpacePicker worksheetId={persistence.savedId} title={worksheet.title} language={worksheet.language} onClose={() => persistence.setSharing(false)} onShared={persistence.shared} /> : null}
  </main>;
}
