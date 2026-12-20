import { useLocale } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { MAX_STOP_RADIUS, MIN_STOP_RADIUS } from "@/lib/explore/guide";
import { waypointCopy } from "./waypointCopy";
import "./waypoints.css";

export function RadiusControl({ meters, onChange }: { meters: number; onChange: (value: number) => void }) {
  const ui = waypointCopy(useLocale());
  return <div className="tour-radius" role="group" aria-label={ui.radius}>
    <span>{ui.radius}</span>
    <button type="button" aria-label={ui.smaller} title={ui.smaller}
      disabled={meters <= MIN_STOP_RADIUS} onClick={() => onChange(meters - 1)}><Minus size={15} aria-hidden /></button>
    <output>{meters} m</output>
    <button type="button" aria-label={ui.larger} title={ui.larger}
      disabled={meters >= MAX_STOP_RADIUS} onClick={() => onChange(meters + 1)}><Plus size={15} aria-hidden /></button>
    {meters < 15 && <small>{ui.small}</small>}
  </div>;
}
