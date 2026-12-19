"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import { fetchAuthenticatedFileBlob } from "@/lib/spaceFiles.client";
import ProtectedSpaceImage from "@/components/ProtectedSpaceImage";
import { useReportDuration } from "./AudioTiming";
import type { ExploreCopy } from "./copy";

export function ExploreImage({ source, alt }: { source: string; alt: string }) {
  return <ProtectedSpaceImage src={source} alt={alt} loading="lazy" />;
}

export type ExploreAudioControls = { play: () => void; pause: () => void };

type AudioProps = {
  source: string;
  copy: ExploreCopy;
  ref?: Ref<ExploreAudioControls>;
  onPlay?: () => void;
};

function PrivateExploreAudio({ source, copy, ref, onPlay }: AudioProps) {
  const report = useReportDuration();
  const audio = useRef<HTMLAudioElement>(null);
  const [objectUrl, setObjectUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const resource = useRef<{ abort: AbortController; url?: string } | null>(null);
  useEffect(() => {
    let account = auth.currentUser;
    const release = () => {
      resource.current?.abort.abort();
      if (resource.current?.url) URL.revokeObjectURL(resource.current.url);
      resource.current = null;
    };
    const unsubscribe = onAuthStateChanged(auth, user => {
      if (user === account) return;
      account = user;
      release();
      setObjectUrl("");
      setState("idle");
    });
    return () => { unsubscribe(); release(); };
  }, []);

  async function open() {
    if (resource.current) return;
    const user = auth.currentUser;
    const current: { abort: AbortController; url?: string } = { abort: new AbortController() };
    resource.current = current;
    setState("loading");
    try {
      const blob = await fetchAuthenticatedFileBlob(source, { signal: current.abort.signal });
      if (current.abort.signal.aborted || auth.currentUser !== user) return;
      current.url = URL.createObjectURL(blob);
      setObjectUrl(current.url);
      setState("idle");
    } catch {
      if (!current.abort.signal.aborted) {
        resource.current = null;
        setState("error");
      }
    }
  }

  useImperativeHandle(ref, () => ({
    play() {
      if (audio.current) void audio.current.play().catch(() => {});
      else void open();
    },
    pause() {
      audio.current?.pause();
      if (!audio.current && resource.current) {
        resource.current.abort.abort();
        if (resource.current.url) URL.revokeObjectURL(resource.current.url);
        resource.current = null;
        setObjectUrl("");
        setState("idle");
      }
    },
  }));

  return objectUrl
    ? <audio ref={audio} controls autoPlay preload="none" src={objectUrl} onPlay={onPlay} aria-label={copy.audio}
        onDurationChange={event => report?.(source, event.currentTarget.duration)} />
    : <div className="explore-actions">
      <button type="button" disabled={state === "loading"} onClick={open}>{state === "loading" ? copy.loadingAudio : copy.playAudio}</button>
      {state === "error" && <small role="status">{copy.audioError}</small>}
    </div>;
}

export function ExploreAudio({ source, copy, ref, onPlay }: AudioProps) {
  const report = useReportDuration();
  const audio = useRef<HTMLAudioElement>(null);
  const privateSource = Boolean(privateSpaceFileUrlId(source));
  useImperativeHandle(privateSource ? undefined : ref, () => ({
    play() { void audio.current?.play().catch(() => {}); },
    pause() { audio.current?.pause(); },
  }));

  return privateSource
    ? <PrivateExploreAudio key={source} source={source} copy={copy} ref={ref} onPlay={onPlay} />
    : <audio ref={audio} controls preload={report ? "metadata" : "none"} src={source} onPlay={onPlay} aria-label={copy.audio} />;
}
