"use client";

import { useState } from "react";
import { checkedPoint, type Point } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";

export default function MapCoordinates({ point, copy, onChange, compact = false }: {
  point: Point | null;
  copy: ExploreCopy;
  onChange: (point: Point | null) => void;
  compact?: boolean;
}) {
  const [lat, setLat] = useState(point?.lat.toString() ?? "");
  const [lng, setLng] = useState(point?.lng.toString() ?? "");
  const [invalid, setInvalid] = useState(false);

  function setPoint() {
    const value = lat.trim() && lng.trim()
      ? checkedPoint(Number(lat.replace(",", ".")), Number(lng.replace(",", "."))) : null;
    setInvalid(!value);
    if (value) onChange(value);
  }

  const fields = <div className="explore-coordinates">
    <label>{copy.latitude}<input inputMode="decimal" value={lat} onChange={event => setLat(event.target.value)} /></label>
    <label>{copy.longitude}<input inputMode="decimal" value={lng} onChange={event => setLng(event.target.value)} /></label>
  </div>;
  const error = invalid && <p role="alert">{copy.coordinateError}</p>;

  if (compact) return <form className="explore-coordinate-entry" onSubmit={event => {
    event.preventDefault();
    setPoint();
  }}>
    <div className="explore-coordinate-fields">
      {fields}
      <button type="submit">{copy.applyPoint}</button>
    </div>
    {error}
  </form>;

  return <>
    {fields}
    <div className="explore-actions">
      <button type="button" onClick={setPoint}>{copy.setPoint}</button>
      {point && <button type="button" onClick={() => onChange(null)}>{copy.clearPoint}</button>}
    </div>
    {error}
  </>;
}
