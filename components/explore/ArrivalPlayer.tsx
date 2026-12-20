"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import { fetchAuthenticatedFileBlob } from "@/lib/spaceFiles.client";
import type { ExploreCopy } from "./copy";

// Use the same media element for the initial tap and each arrival.
const SILENCE = "data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
export type ArrivalControls = {
  enable: () => void;
  play: (source: string) => void;
  pause: () => boolean;
  reset: () => void;
};

export function ArrivalPlayer({ copy, ref, onPlay, source }: {
  copy: ExploreCopy; ref: Ref<ArrivalControls>; onPlay?: () => void; source?: string;
}) {
  const element = useRef<HTMLAudioElement>(null);
  const resource = useRef<{ source: string; controller: AbortController; url?: string; ready: boolean } | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "blocked" | "error">("idle");

  function release() {
    const current = resource.current;
    resource.current = null;
    current?.controller.abort();
    if (current?.url) URL.revokeObjectURL(current.url);
  }

  useEffect(() => {
    const audio = element.current;
    let user = auth.currentUser;
    const unsubscribe = onAuthStateChanged(auth, next => {
      if (next === user) return;
      user = next;
      release();
      element.current?.pause();
      element.current?.removeAttribute("src");
      element.current?.load();
      setState("idle");
    });
    return () => { unsubscribe(); audio?.pause(); release(); };
  }, []);

  function start(audio: HTMLAudioElement, request: NonNullable<typeof resource.current>) {
    void audio.play().catch(error => {
      if (resource.current !== request) return;
      if (error.name === "NotAllowedError") setState("blocked");
      else if (error.name !== "AbortError") setState("error");
    });
  }

  async function play(source: string) {
    const audio = element.current;
    if (!audio) return;
    if (resource.current?.source === source) {
      if (resource.current.ready) start(audio, resource.current);
      return;
    }
    audio.pause();
    release();
    const request: NonNullable<typeof resource.current> = { source, controller: new AbortController(), ready: false };
    resource.current = request;
    const user = auth.currentUser;
    try {
      if (privateSpaceFileUrlId(source)) {
        setState("loading");
        const blob = await fetchAuthenticatedFileBlob(source, { signal: request.controller.signal });
        if (request.controller.signal.aborted || auth.currentUser !== user) return;
        request.url = URL.createObjectURL(blob);
      }
      audio.src = request.url ?? source;
      request.ready = true;
      setState("ready");
      start(audio, request);
    } catch {
      if (resource.current !== request) return;
      release();
      setState("error");
    }
  }

  useImperativeHandle(ref, () => ({
    enable() {
      const audio = element.current;
      if (audio && !audio.hasAttribute("src")) {
        audio.src = SILENCE;
        void audio.play().catch(() => {});
      }
    },
    play(source) { void play(source); },
    reset() {
      element.current?.pause();
      release();
      setState("idle");
    },
    pause() {
      const active = !!resource.current && (!resource.current.ready || element.current?.paused === false);
      element.current?.pause();
      if (resource.current && !resource.current.ready) {
        release();
        setState("idle");
      }
      return active;
    },
  }));

  return <div className="explore-arrival-audio">
    <audio ref={element} controls preload="none" aria-label={copy.audio} hidden={state !== "ready" && (state !== "blocked" || !!source)}
      onPlaying={event => {
        if (!resource.current?.ready || event.currentTarget.paused) return;
        setState("ready");
        onPlay?.();
      }} />
    {source && (state === "idle" || state === "error" || state === "blocked") && <button type="button" onClick={() => {
      if (state === "error") release();
      void play(source);
    }}>{copy.playAudio}</button>}
    {state === "loading" && <p role="status">{copy.loadingAudio}</p>}
    {state === "blocked" && <p role="status">{copy.autoBlocked}</p>}
    {state === "error" && <p role="status">{copy.audioError}</p>}
  </div>;
}
