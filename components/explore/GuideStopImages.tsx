"use client";

import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useLocale } from "next-intl";
import { useLayoutEffect, useRef, useState, type PointerEvent, type TouchEvent } from "react";
import type { GuideImage } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";
import { ExploreImage } from "./ExploreStopMedia";
import "./guidePhotos.css";

type Photos = { images: GuideImage[]; copy: ExploreCopy };

// A tap immediately following a swipe may not generate a click. Handle it once
// and leave scrolling, multi-touch, and taps outside the button to the browser.
export function tapControl(event: TouchEvent<HTMLButtonElement>, action: () => void) {
  const touch = event.changedTouches[0];
  if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1
    || !event.currentTarget.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return;
  event.preventDefault();
  action();
}

export function GuideStopImages({ images, copy }: Photos) {
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const current = Math.min(index, images.length - 1);

  return <div className="explore-guide-photos">
    <PhotoCarousel images={images} copy={copy} current={current} select={setIndex} expand={() => setFullscreen(true)} />
    {fullscreen && <PhotoViewer images={images} copy={copy} initial={current} close={last => {
      setIndex(last);
      setFullscreen(false);
    }} />}
  </div>;
}

export function PhotoViewer({ images, copy, initial, close }: Photos & { initial: number; close: (index: number) => void }) {
  const [index, setIndex] = useState(initial);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = Math.min(index, images.length - 1);

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="guide-photo-viewer explore-no-print" aria-label={copy.imagesTab}
    onCancel={event => {
      event.preventDefault();
      event.stopPropagation();
      close(current);
    }}>
    <PhotoCarousel images={images} copy={copy} current={current} select={setIndex} dismiss={() => close(current)} />
  </dialog>;
}

function PhotoCarousel({ images, copy, current, select, expand, dismiss }: Photos & {
  current: number; select: (index: number) => void; expand?: () => void; dismiss?: () => void;
}) {
  const locale = useLocale();
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const suppressClick = useRef(false);
  const last = images.length - 1;
  const image = images[current];
  const position = copy.guideImagePosition.replace("{current}", String(current + 1)).replace("{total}", String(images.length));

  function move(offset: number) {
    select(Math.max(0, Math.min(last, current + offset)));
  }

  function startSwipe(event: PointerEvent<HTMLElement>) {
    const zoomed = (window.visualViewport?.scale ?? 1) > 1;
    suppressClick.current = !event.isPrimary;
    gesture.current = suppressClick.current || zoomed || event.pointerType === "mouse" ? null
      : { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  }

  function finishSwipe(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.pointerId !== event.pointerId) return;
    gesture.current = null;
    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    // Mobile browsers may synthesize a click at the end of a horizontal swipe.
    suppressClick.current = Math.hypot(horizontal, vertical) > 10;
    if (Math.abs(horizontal) >= 40 && Math.abs(horizontal) > Math.abs(vertical) * 1.5) {
      move(horizontal < 0 ? 1 : -1);
    }
  }

  const swipe = {
    onPointerDown: startSwipe, onPointerUp: finishSwipe,
    onPointerCancel: () => { gesture.current = null; suppressClick.current = true; },
  };
  const photo = <ExploreImage key={image.id} source={image.source} alt={image.alt} />;

  return <div className="guide-photo-carousel" dir="ltr" onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !last) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  }}>
    {dismiss && <button type="button" className="guide-photo-close" aria-label={copy.closeGuideImage}
      onTouchEnd={event => tapControl(event, dismiss)} onClick={dismiss}>
      <X size={24} aria-hidden />
    </button>}
    {expand ? <button type="button" className="explore-guide-photo-frame" {...swipe}
      aria-label={[copy.openGuideImage, image.alt].filter(Boolean).join(" · ")}
      onTouchEnd={event => {
        if (!suppressClick.current && (window.visualViewport?.scale ?? 1) <= 1) tapControl(event, expand);
      }}
      onClick={event => {
        if (!event.detail || !suppressClick.current) expand();
        suppressClick.current = false;
      }}>
      {photo}
      <span className="guide-photo-expand explore-no-print"><Maximize2 size={17} aria-hidden /></span>
    </button> : <div className="guide-photo-stage" {...swipe}>{photo}</div>}
    {last > 0 && <div className="explore-guide-photo-controls explore-no-print" role="group" aria-label={copy.imagesTab} lang={locale}>
      <button type="button" aria-label={copy.previousGuideImage} aria-disabled={current === 0}
        onTouchEnd={event => tapControl(event, () => move(-1))} onClick={() => move(-1)}>
        <ChevronLeft size={21} aria-hidden />
      </button>
      <span role="status">{position}</span>
      <button type="button" aria-label={copy.nextGuideImage} aria-disabled={current === last}
        onTouchEnd={event => tapControl(event, () => move(1))} onClick={() => move(1)}>
        <ChevronRight size={21} aria-hidden />
      </button>
    </div>}
  </div>;
}
