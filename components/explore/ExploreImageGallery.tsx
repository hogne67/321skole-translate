"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import { IMAGE_TYPES, MAX_STOP_IMAGES, type GuideImage } from "@/lib/explore/guide";
import { POST_FIELDS } from "@/lib/explore/localization";
import type { ExploreCopy } from "./copy";
import { ExploreImage } from "./ExploreStopMedia";

export function ExploreImageGallery({ copy, photos, disabled, onChoose, onDescribe, onRemove, primaryDescriptionLanguage }: {
  copy: ExploreCopy;
  photos: GuideImage[];
  disabled: boolean;
  onChoose: (files: File[], replaceId?: string) => Promise<{ selected?: string; error?: string }>;
  onDescribe: (id: string, alt: string) => void;
  onRemove: (id: string) => void;
  primaryDescriptionLanguage?: ReactNode;
}) {
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState("");
  const photo = photos.find(image => image.id === selected) ?? photos[0];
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
      <div className="explore-image-gallery-thumbs">
        {photos.map((image, index) => <button type="button" key={image.id}
          aria-label={copy.imageNumber.replace("{number}", String(index + 1))} aria-pressed={photo.id === image.id}
          disabled={disabled} onClick={() => setSelected(image.id)}>
          <ExploreImage source={image.source} alt="" />
        </button>)}
      </div>
      <div className="explore-image-gallery-details">
        {photo.id === "primary" && primaryDescriptionLanguage}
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
