"use client";

import { useEffect, useRef, useState } from "react";
import { AUDIO_TYPES } from "@/lib/explore/guide";
import type { ExploreCopy } from "./copy";

export function ExploreRecorder({ copy, onRecord, onActive, disabled, maxMinutes = 1 }: {
  copy: ExploreCopy;
  disabled?: boolean;
  maxMinutes?: number;
  onRecord: (audio: Blob) => Promise<void>;
  onActive: (active: boolean) => void;
}) {
  const [state, setState] = useState<"idle" | "starting" | "recording" | "saving">("idle");
  const [error, setError] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const generation = useRef(0);

  useEffect(() => () => {
    generation.current++;
    window.clearTimeout(timer.current);
    stream.current?.getTracks().forEach(track => track.stop());
    onActive(false);
  }, [onActive]);

  useEffect(() => {
    if (state !== "recording") return;
    const counter = window.setInterval(() => {
      setElapsed(Math.min(maxMinutes * 60, Math.floor((performance.now() - startedAt.current) / 1000)));
    }, 1000);
    return () => window.clearInterval(counter);
  }, [state, maxMinutes]);

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(true);
      return;
    }
    const attempt = ++generation.current;
    setState("starting");
    setError(false);
    onActive(true);
    let input: MediaStream | null = null;
    try {
      input = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (attempt !== generation.current) {
        input.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = input;
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(type => MediaRecorder.isTypeSupported(type));
      const next = new MediaRecorder(input, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      next.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      next.onerror = () => {
        if (attempt !== generation.current) return;
        generation.current++;
        input?.getTracks().forEach(track => track.stop());
        window.clearTimeout(timer.current);
        recorder.current = null;
        stream.current = null;
        setError(true);
        setState("idle");
        onActive(false);
      };
      next.onstop = async () => {
        window.clearTimeout(timer.current);
        input?.getTracks().forEach(track => track.stop());
        if (attempt !== generation.current) return;
        recorder.current = null;
        stream.current = null;
        setState("saving");
        const type = (next.mimeType || chunks[0]?.type || "").split(";")[0];
        try {
          if (!chunks.length || !AUDIO_TYPES.split(",").includes(type)) throw new Error("Unsupported recording");
          await onRecord(new Blob(chunks, { type }));
        } catch {
          if (attempt === generation.current) setError(true);
        } finally {
          if (attempt === generation.current) {
            setState("idle");
            onActive(false);
          }
        }
      };
      recorder.current = next;
      next.start();
      startedAt.current = performance.now();
      setElapsed(0);
      setState("recording");
      timer.current = window.setTimeout(() => { if (next.state === "recording") next.stop(); }, maxMinutes * 60_000);
    } catch {
      input?.getTracks().forEach(track => track.stop());
      if (attempt === generation.current) {
        recorder.current = null;
        stream.current = null;
        setError(true);
        setState("idle");
        onActive(false);
      }
    }
  }

  const recordLabel = copy.record.replace("{minutes}", String(maxMinutes));
  const seconds = String(elapsed % 60).padStart(2, "0");

  return <div className="explore-actions">
    {state === "recording" && <span role="timer" aria-label={copy.recordingTime}>{Math.floor(elapsed / 60)}:{seconds} / {maxMinutes}:00</span>}
    {state === "recording"
      ? <button type="button" onClick={() => { if (recorder.current?.state === "recording") recorder.current.stop(); }}>{copy.stopRecording}</button>
      : <button type="button" disabled={disabled || state !== "idle"} onClick={start}>{recordLabel}</button>}
    {error && <small role="status">{copy.recordError}</small>}
  </div>;
}
