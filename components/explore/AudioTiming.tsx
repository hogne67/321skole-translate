"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AUDIO_TYPES, MAX_AUDIO, type GuideStop } from "@/lib/explore/guide";
import type { AudioDurations } from "@/lib/explore/manuscriptTiming";

const Durations = createContext<AudioDurations>(new Map());
const ReportDuration = createContext<((source: string, seconds: number) => void) | null>(null);
export const useAudioDurations = () => useContext(Durations);
export const useReportDuration = () => useContext(ReportDuration);

// Only probe embedded audio. Access-controlled files are measured by the existing
// player once the user opens them, without initiating a separate download.
function embeddedAudio(source: string) {
  return source.length <= Math.ceil(MAX_AUDIO / 3) * 4 + 50 &&
    AUDIO_TYPES.split(",").some(type => source.startsWith("data:" + type + ";base64,"));
}

function probeAudio(source: string, report: (duration: number | null) => void) {
  const audio = new Audio();
  let closed = false;
  const timer = window.setTimeout(() => finish(null), 8000);
  function close() {
    closed = true;
    window.clearTimeout(timer);
    audio.onloadedmetadata = audio.onerror = null;
    audio.removeAttribute("src");
    audio.load();
  }
  function finish(seconds: number | null) {
    if (closed) return;
    close();
    report(seconds);
  }
  audio.preload = "metadata";
  audio.onloadedmetadata = async () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) return finish(audio.duration);
    // MediaRecorder may leave WebM duration at Infinity. The last seekable
    // timestamp can omit the last packet, so measure the decoded samples.
    try {
      const data = atob(source.slice(source.indexOf(",") + 1));
      const bytes = new Uint8Array(data.length);
      for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
      const context = new OfflineAudioContext(1, 1, 8000);
      const { duration } = await context.decodeAudioData(bytes.buffer);
      finish(Number.isFinite(duration) && duration > 0 ? duration : null);
    } catch {
      finish(null);
    }
  };
  audio.onerror = () => finish(null);
  audio.src = source;
  return close;
}

export default function AudioTiming({ stops, children }: { stops: GuideStop[]; children: ReactNode }) {
  const [known, setKnown] = useState<AudioDurations>(() => new Map());
  const sources = useMemo(() => {
    const audio = new Set<string>();
    for (const stop of stops) {
      if (stop.audio) audio.add(stop.audio);
      for (const variant of Object.values(stop.translations ?? {})) {
        if (variant.audio) audio.add(variant.audio);
      }
    }
    return audio;
  }, [stops]);

  // Read one file at a time. A source change cancels the previous probe.
  const durations = useMemo(() => {
    const active = new Map<string, number | null>();
    for (const source of sources) {
      const duration = known.get(source);
      if (duration !== undefined || !embeddedAudio(source)) active.set(source, duration ?? null);
    }
    return active;
  }, [known, sources]);
  const next = Array.from(sources).find(source => !durations.has(source));
  useEffect(() => {
    if (!next) return;
    return probeAudio(next, seconds => {
      setKnown(current => current.has(next) ? current : new Map(current).set(next, seconds));
    });
  }, [next]);
  useEffect(() => {
    setKnown(current => {
      if (Array.from(current.keys()).every(source => sources.has(source))) return current;
      return new Map(Array.from(current).filter(([source]) => sources.has(source)));
    });
  }, [sources]);

  const report = useCallback((source: string, seconds: number) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    setKnown(current => current.get(source) === seconds ? current : new Map(current).set(source, seconds));
  }, []);

  return <ReportDuration.Provider value={report}>
    <Durations.Provider value={durations}>{children}</Durations.Provider>
  </ReportDuration.Provider>;
}
