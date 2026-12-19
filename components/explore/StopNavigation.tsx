"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { GripVertical } from "lucide-react";
import type { GuideStop } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";

type Props = {
  stops: GuideStop[];
  activeId?: string;
  disabled: boolean;
  onOpen: (id: string) => void;
  onMove?: (id: string, destination: number) => boolean;
  copy: ExploreCopy;
};

type Drag = {
  pointerId: number;
  source: number;
  stops: GuideStop[];
  x: number;
  y: number;
  moving: boolean;
};

// Slots are the gaps before, between and after the rows, including the dragged row.
function dropSlot(list: HTMLOListElement, drag: Drag) {
  const { x, y, source } = drag;
  const bounds = list.getBoundingClientRect();
  const rail = list.parentElement!.getBoundingClientRect();
  if (x < bounds.left - 8 || x > bounds.right + 8 ||
      y < Math.max(rail.top, bounds.top - 10) || y > Math.min(rail.bottom, bounds.bottom + 10)) return -1;
  for (let i = 0; i < list.children.length; i++) {
    const row = list.children[i].getBoundingClientRect();
    // Dropping on the centre of a row takes that row's position in either direction.
    if (y < row.top + row.height / 2 + (i < source ? 1 : -1)) return i;
  }
  return list.children.length;
}

export default function StopNavigation({ stops, activeId, disabled, onOpen, onMove, copy }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [source, setSource] = useState(-1);
  const [slot, setSlot] = useState(-1);
  const [announcement, setAnnouncement] = useState("");
  const sortable = !!onMove && !disabled && stops.length > 1;

  function cancel() {
    drag.current = null;
    setSource(-1);
    setSlot(-1);
  }

  useEffect(() => {
    if (source < 0) return;
    const rows = list.current!;
    const rail = rows.parentElement!;
    let frame: number;
    function scroll() {
      const current = drag.current;
      if (!current) return;
      const { top, bottom, left, right } = rail.getBoundingClientRect();
      const edge = Math.min(bottom, window.innerHeight);
      const { x, y } = current;
      if (x >= left && x <= right && y >= top && y <= edge) {
        const step = y < top + 36 ? -8 : y > edge - 36 ? 8 : 0;
        if (step) {
          if (step > 0 && bottom > window.innerHeight) window.scrollBy(0, step);
          else rail.scrollTop += step;
          setSlot(dropSlot(rows, current));
        }
      }
      frame = requestAnimationFrame(scroll);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") cancel();
    }
    frame = requestAnimationFrame(scroll);
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
    };
  }, [source]);

  function move(index: number, destination: number) {
    if (!sortable || index === destination || destination < 0 || destination >= stops.length) return;
    if (onMove?.(stops[index].id, destination)) {
      setAnnouncement(copy.stopMoved.replace("{number}", String(destination + 1)));
    }
  }

  function start(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    if (!sortable || (event.pointerType !== "mouse" && !(event.target as Element).closest(".explore-stop-grip"))) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, source: index, stops, x: event.clientX, y: event.clientY, moving: false };
  }

  function track(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.moving) {
      if (Math.hypot(event.clientX - current.x, event.clientY - current.y) < 6) return;
      current.moving = true;
      suppressClick.current = true;
      setSource(current.source);
    }
    current.x = event.clientX;
    current.y = event.clientY;
    setSlot(dropSlot(list.current!, current));
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    cancel();
    if (!current.moving || current.stops !== stops) return;
    const gap = dropSlot(list.current!, { ...current, x: event.clientX, y: event.clientY });
    move(current.source, gap > current.source ? gap - 1 : gap);
  }

  const marker = slot === source || slot === source + 1 ? -1 : slot;
  return <>
    <ol ref={list} className="explore-stop-list" data-moving={source >= 0 || undefined}>
      {stops.map((item, index) => <li key={item.id} data-dragging={source === index || undefined}
        data-drop={marker === index ? "before" : marker === stops.length && index === marker - 1 ? "after" : undefined}>
        <button type="button" aria-pressed={activeId === item.id} disabled={disabled}
          title={sortable ? copy.dragStop : undefined} aria-keyshortcuts={sortable ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
          onPointerDown={event => start(event, index)} onPointerMove={track} onPointerUp={finish}
          onPointerCancel={cancel} onLostPointerCapture={cancel}
          onClick={event => { if (!suppressClick.current || event.detail === 0) onOpen(item.id); }}
          onKeyDown={event => {
            if (!sortable || !event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
            event.preventDefault();
            if (drag.current) return;
            move(index, index + (event.key === "ArrowUp" ? -1 : 1));
            const button = event.currentTarget;
            requestAnimationFrame(() => {
              button.focus({ preventScroll: true });
              button.scrollIntoView({ block: "nearest" });
            });
          }}>
          <span className="explore-number" aria-hidden="true">{index + 1}</span>
          <span className="explore-stop-label" dir="auto">{item.title.trim() || copy.stop + " " + (index + 1)}</span>
          {onMove && stops.length > 1 && <span className="explore-stop-grip" aria-hidden="true"><GripVertical size={16} /></span>}
        </button>
      </li>)}
    </ol>
    {onMove && <span role="status" className="explore-stop-announcement">{announcement}</span>}
  </>;
}
