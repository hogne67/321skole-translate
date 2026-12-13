"use client";

import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { privateSpaceFileUrlId } from "@/lib/spaceFiles";
import { fetchAuthenticatedFileBlob } from "@/lib/spaceFiles.client";
import ProtectedSpaceImage from "@/components/ProtectedSpaceImage";
import type { ExploreCopy } from "./copy";

export function ExploreImage({ source, alt }: { source: string; alt: string }) {
  return <ProtectedSpaceImage src={source} alt={alt} loading="lazy" />;
}

function PrivateExploreAudio({ source, copy }: { source: string; copy: ExploreCopy }) {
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
      if (!current.abort.signal.aborted) setState("error");
    }
  }

  return objectUrl
    ? <audio controls autoPlay preload="none" src={objectUrl} aria-label={copy.audio} />
    : <div className="explore-actions">
      <button type="button" disabled={state === "loading"} onClick={open}>{state === "loading" ? copy.loadingAudio : copy.playAudio}</button>
      {state === "error" && <small role="status">{copy.audioError}</small>}
    </div>;
}

export function ExploreAudio({ source, copy }: { source: string; copy: ExploreCopy }) {
  return privateSpaceFileUrlId(source)
    ? <PrivateExploreAudio key={source} source={source} copy={copy} />
    : <audio controls preload="none" src={source} aria-label={copy.audio} />;
}
