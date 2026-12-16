"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "next-intl";
import { useRef, useState, type PointerEvent, type TouchEvent } from "react";
import type { GuideImage } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";
import { ExploreImage } from "./ExploreStopMedia";

export function GuideStopImages({ images, copy }: { images: GuideImage[]; copy: ExploreCopy }) {
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const gesture = useRef<{ x: number; y: number; pointerId: number }>(null);
  const lastIndex = images.length - 1;
  const current = Math.min(index, lastIndex);
  const image = images[current];

  function move(offset: number) {
    setIndex(previous => {
      const next = Math.min(previous, lastIndex) + offset;
      return Math.max(0, Math.min(lastIndex, next));
    });
  }

  function tapControl(event: TouchEvent<HTMLButtonElement>, offset: number) {
    const touch = event.changedTouches[0];
    if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1
      || !event.currentTarget.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return;
    // A synthesized click from the same touch must not advance the gallery again.
    event.preventDefault();
    move(offset);
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch") return;
    gesture.current = event.isPrimary ? { x: event.clientX, y: event.clientY, pointerId: event.pointerId } : null;
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.pointerId !== event.pointerId) return;
    gesture.current = null;
    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    if (Math.abs(horizontal) >= 40 && Math.abs(horizontal) > Math.abs(vertical) * 1.5) {
      move(horizontal < 0 ? 1 : -1);
    }
  }

  return <div className="explore-guide-photos">
    <div className="explore-guide-photo-frame" onPointerDown={startSwipe} onPointerUp={finishSwipe}
      onPointerCancel={() => { gesture.current = null; }}>
      <ExploreImage key={image.id} source={image.source} alt={image.alt} />
    </div>
    <div className="explore-guide-photo-controls explore-no-print" role="group" aria-label={copy.imagesTab} lang={locale} dir="ltr">
      <button type="button" aria-label={copy.previousGuideImage} aria-disabled={current === 0}
        onTouchEnd={event => tapControl(event, -1)} onClick={() => move(-1)}>
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <span role="status">{copy.guideImagePosition.replace("{current}", String(current + 1)).replace("{total}", String(images.length))}</span>
      <button type="button" aria-label={copy.nextGuideImage} aria-disabled={current === lastIndex}
        onTouchEnd={event => tapControl(event, 1)} onClick={() => move(1)}>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  </div>;
}
