"use client";

import { useEffect, useEffectEvent } from "react";
import { checkedPoint } from "@/lib/explore/guide";
import type { GuidePosition } from "@/lib/explore/arrival";

export function useGuidePositionWatch(active: boolean, onFix: (point: GuidePosition) => void, onError: (denied: boolean) => void) {
  const fix = useEffectEvent(onFix);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    if (!active) return;
    let watching = true;
    if (!navigator.geolocation) {
      fail(true);
      return;
    }
    const id = navigator.geolocation.watchPosition(({ coords }) => {
      const point = checkedPoint(coords.latitude, coords.longitude);
      if (watching && point) fix({ ...point, accuracy: coords.accuracy });
    }, error => {
      if (watching) fail(error.code === 1);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 });
    return () => {
      watching = false;
      navigator.geolocation.clearWatch(id);
    };
  }, [active]);
}
