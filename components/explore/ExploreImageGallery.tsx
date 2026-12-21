"use client";

import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { useRef, useState, type ChangeEvent, type PointerEvent, type ReactNode } from "react";
import { IMAGE_TYPES, MAX_STOP_IMAGES, PRIMARY_IMAGE_ID, type GuideImage } from "@/lib/explore/guide";
import { POST_FIELDS } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";
import { ExploreImage } from "./ExploreStopMedia";
import { PhotoViewer, tapControl } from "./GuideStopImages";

export function ExploreImageGallery({ copy, photos, disabled, onChoose, onDescribe, onRemove, onMove, primaryDescriptionLanguage }: {
  copy: ExploreCopy;
  photos: GuideImage[];
  disabled: boolean;
  onChoose: (files: File[], replaceId?: string) => Promise<{ selected?: string; error?: string }>;
  onDescribe: (id: string, alt: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, index: number) => void;
  primaryDescriptionLanguage?: ReactNode;
}) {
  const [selected, setSelected] = useState<string>();
  const [fullscreen, setFullscreen] = useState(false);
  const expandTap = useRef(false);
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState<{ id: string; target?: string }>();
  const pointer = useRef<{ id: string; pointerId: number; x: number; y: number; moved: boolean }>(null);
  const photo = photos.find(image => image.id === selected) ?? photos[0];
  const photoIndex = photo ? photos.indexOf(photo) : -1;
  const canReorder = !disabled && photos.length > 1;
  const addDisabled = disabled || photos.length >= MAX_STOP_IMAGES;
  const count = copy.imageCount.replace("{count}", String(photos.length)).replace("{max}", String(MAX_STOP_IMAGES));

  async function selectFiles(event: ChangeEvent<HTMLInputElement>, replaceId?: string) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;

    const result = await onChoose(files, replaceId);
    if (result.selected) setSelected(result.selected);
    setError(result.error ?? "");
  }

  function moveImage(id: string, index: number) {
    if (!canReorder || index < 0 || index >= photos.length || photos[index].id === id) return;
    onMove(id, index);
    setSelected(id);
    setAnnouncement(copy.imageMoved.replace("{number}", String(index + 1)));
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, id: string) {
    if (!canReorder || !event.isPrimary || event.button !== 0) return;
    pointer.current = { id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dropTarget(event: PointerEvent<HTMLButtonElement>) {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-image-id]");
    return target?.parentElement === event.currentTarget.parentElement ? target?.dataset.imageId : undefined;
  }

  function trackDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = pointer.current;
    if (drag?.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
    drag.moved = true;
    const target = dropTarget(event);
    setDragging(current => current?.id === drag.id && current.target === target ? current : { id: drag.id, target });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, drop = false) {
    const drag = pointer.current;
    if (drag?.pointerId !== event.pointerId) return;
    if (drop && drag.moved) {
      const target = dropTarget(event);
      moveImage(drag.id, photos.findIndex(image => image.id === target));
    }
    pointer.current = null;
    setDragging(undefined);
  }

  return <div className="explore-image-gallery">
    <div className="explore-image-gallery-header">
      <label className="explore-file" data-disabled={addDisabled}>{copy.addImages}
        <input type="file" accept={IMAGE_TYPES} multiple disabled={addDisabled} onChange={event => selectFiles(event)} />
      </label>
      <small role="status">{count}</small>
      <small>{copy.imageFormats}</small>
    </div>
    {error && <small role="alert">{error}</small>}
    {photo && <>
      <div className="explore-image-gallery-thumbs" data-reorder={canReorder} onDragStart={event => event.preventDefault()}>
        {photos.map((image, index) => <button type="button" key={image.id} data-image-id={image.id}
          data-dragging={dragging?.id === image.id}
          data-drop-target={dragging?.target === image.id && dragging.id !== image.id}
          aria-label={copy.imageNumber.replace("{number}", String(index + 1))} aria-pressed={photo.id === image.id}
          disabled={disabled} onClick={() => setSelected(image.id)}
          onPointerDown={event => startDrag(event, image.id)} onPointerMove={trackDrag}
          onPointerUp={event => endDrag(event, true)} onPointerCancel={event => endDrag(event)}
          onLostPointerCapture={event => endDrag(event)}>
          <ExploreImage source={image.source} alt="" />
        </button>)}
      </div>
      <div className="explore-image-gallery-order">
        <button type="button" className="explore-image-expand" aria-haspopup="dialog" disabled={disabled}
          onTouchStart={event => { expandTap.current = event.touches.length === 1; }}
          onTouchMove={() => { expandTap.current = false; }}
          onTouchEnd={event => {
            if (!disabled && expandTap.current) tapControl(event, () => setFullscreen(true));
          }}
          onClick={() => setFullscreen(true)}>
          <Maximize2 size={16} aria-hidden />{copy.openGuideImage}
        </button>
        {photos.length > 1 && <div className="explore-actions">
          <button type="button" aria-label={copy.moveImageEarlier} title={copy.moveImageEarlier}
            aria-disabled={!canReorder || photoIndex === 0} onClick={() => moveImage(photo.id, photoIndex - 1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label={copy.moveImageLater} title={copy.moveImageLater}
            aria-disabled={!canReorder || photoIndex === photos.length - 1} onClick={() => moveImage(photo.id, photoIndex + 1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>}
        {photos.length > 1 && <small>{copy.imageOrderHelp}</small>}
        <span className="sr-only" role="status">{announcement}</span>
      </div>
      {fullscreen && <PhotoViewer images={photos} copy={copy} initial={photoIndex} close={index => {
        setSelected(photos[index].id);
        setFullscreen(false);
      }} />}
      <div className="explore-image-gallery-details">
        {photo.id === PRIMARY_IMAGE_ID && primaryDescriptionLanguage}
        <label>{copy.alt}<input dir="auto" maxLength={POST_FIELDS.imageAlt} value={photo.alt}
          disabled={disabled} onChange={event => onDescribe(photo.id, event.target.value)} /></label>
        <div className="explore-actions">
          <label className="explore-file" data-disabled={disabled}>{copy.replaceImage}
            <input type="file" accept={IMAGE_TYPES} disabled={disabled} onChange={event => selectFiles(event, photo.id)} />
          </label>
          <button type="button" disabled={disabled} onClick={() => {
            onRemove(photo.id);
            setError("");
          }}>{copy.removeImage}</button>
        </div>
      </div>
    </>}
  </div>;
}
