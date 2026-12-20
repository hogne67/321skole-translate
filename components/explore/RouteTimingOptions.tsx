import { useId, useState } from "react";
import { useLocale } from "next-intl";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { DEFAULT_TOUR_TIMING, type TourTimingOptions } from "@/lib/explore/tourTimingOptions";
import { routeOverviewCopy } from "./routeOverviewCopy";

function Minutes({ label, value, onChange }: {
  label: string; value: number; onChange: (minutes: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const errorId = useId();
  const ui = routeOverviewCopy(useLocale());
  const invalid = !!draft && (!/^\d+$/.test(draft) || Number(draft) > 600);
  return <label>{label}
    <input inputMode="numeric" type="text" value={draft ?? value}
      aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined}
      onFocus={event => event.target.select()}
      onChange={event => {
        const text = event.target.value;
        setDraft(text);
        if (/^\d*$/.test(text) && Number(text) <= 600) onChange(Number(text));
      }}
      onBlur={() => setDraft(null)} />
    {invalid && <small role="alert" id={errorId}>{ui.minutesError}</small>}
  </label>;
}

export default function RouteTimingOptions({ timing, onChange, temporary, disabled }: {
  timing: TourTimingOptions; onChange: (value: TourTimingOptions) => void; temporary: boolean; disabled: boolean;
}) {
  const locale = useLocale();
  const ui = routeOverviewCopy(locale);
  return <details className="route-timing-options">
    <summary>
      <SlidersHorizontal size={15} aria-hidden /><strong>{ui.adjust}</strong>
      <span>{ui.tasks} {timing.taskMinutes} min · {ui.breaks} {timing.breakMinutes} min</span>
      <ChevronDown className="route-chevron" size={16} aria-hidden />
    </summary>
    <fieldset disabled={disabled}>
      <label>{ui.pace}
        <select value={timing.walkingKmh} onChange={event => onChange({ ...timing, walkingKmh: Number(event.target.value) })}>
          {Array.from({ length: 15 }, (_, i) => 1 + i / 2).map(speed =>
            <option key={speed} value={speed}>{speed.toLocaleString(locale)} {ui.speedUnit}</option>)}
        </select>
      </label>
      <Minutes label={ui.taskMinutes} value={timing.taskMinutes} onChange={taskMinutes => onChange({ ...timing, taskMinutes })} />
      <Minutes label={ui.breakMinutes} value={timing.breakMinutes} onChange={breakMinutes => onChange({ ...timing, breakMinutes })} />
      <button type="button" onClick={() => onChange(DEFAULT_TOUR_TIMING)}>{ui.reset}</button>
    </fieldset>
    <small>{ui.durationHelp} {temporary && ui.temporary}</small>
  </details>;
}
