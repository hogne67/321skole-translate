"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLocale } from "next-intl";
import type { GuideWaypoint } from "@/lib/explore/guide";
import { waypointEntries, type GuidePosition } from "@/lib/explore/arrival";
import { waypointCopy, waypointIcons, waypointLabel } from "./waypointCopy";
import "./waypoints.css";

// Both GPS fixes and every intermediate sample from a fast test walk come here.
// Waypoints never select a stop or take over its audio player.
export function useWaypointNotice(items: GuideWaypoint[] | undefined, language: string) {
  const ui = waypointCopy(useLocale());
  const [selected, setSelected] = useState<string[]>([]);
  const inside = useRef(new Set<string>());
  const auto = useRef<string[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const current = items?.filter(item => selected.includes(item.id));
  const label = useCallback((item: GuideWaypoint) => waypointLabel(item, ui), [ui]);
  const show = useCallback((id: string) => {
    window.clearTimeout(timer.current);
    auto.current = [];
    setSelected(id ? [id] : []);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function reset() {
    inside.current.clear();
    show("");
  }

  function accept(position: GuidePosition) {
    if (!items?.length) return;
    const entered = waypointEntries(items, position, inside.current);
    if (entered.length) {
      window.clearTimeout(timer.current);
      auto.current = [...entered, ...auto.current.filter(id => inside.current.has(id) && !entered.includes(id))];
      setSelected(auto.current);
    } else if (auto.current.length && !auto.current.some(id => inside.current.has(id))) {
      // At 50× the entire zone can be crossed in a single frame.
      auto.current = [];
      timer.current = window.setTimeout(() => setSelected([]), 6000);
    }
  }

  const notice = current?.length ? <div className="tour-waypoint-notice">
    <div role="status">
      {current.map(item => {
        const Icon = waypointIcons[item.kind];
        return <div className="tour-waypoint-message" key={item.id}>
          <Icon size={22} aria-hidden />
          <div><strong>{ui.kinds[item.kind]}</strong>
            {item.note.trim() && <div lang={language} dir="auto">{item.note}</div>}
          </div>
        </div>;
      })}
    </div>
    <button type="button" aria-label={ui.close} title={ui.close} onClick={() => show("")}><X size={18} aria-hidden /></button>
  </div> : null;
  return { notice, accept, reset, mapProps: {
    waypoints: items, highlightedWaypoint: selected[0], onWaypoint: show, waypointLabel: label,
  } };
}
