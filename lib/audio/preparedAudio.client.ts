import { getAuth } from "firebase/auth";
import { speechHeaders } from "./headers.client";
import { maxPreparedSpaceAudioBytes, preparedSpaceAudioText, preparedSpaceAudioTypes } from "./preparedSpaceAudio";

export async function fetchPreparedAudio(url: string, text: string, signal?: AbortSignal): Promise<Blob | null> {
  const user = getAuth().currentUser;
  if (!user) throw new Error("Sign in to play audio");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(preparedSpaceAudioText(text)));
  const expected = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
  const headers = await speechHeaders();
  function checkSession() {
    signal?.throwIfAborted();
    if (getAuth().currentUser !== user) throw new Error("Audio session changed");
  }
  checkSession();
  const response = await fetch(url, {
    headers: { ...headers, "X-321school-Reading-Text": expected },
    signal, cache: "no-store", redirect: "error",
  });
  checkSession();
  if (response.status === 204) return null;
  const size = Number(response.headers.get("content-length"));
  const contentType = response.headers.get("content-type");
  if (response.status !== 200 || !preparedSpaceAudioTypes.some(type => type === contentType)
    || !Number.isSafeInteger(size) || size <= 0 || size > maxPreparedSpaceAudioBytes) {
    throw new Error("Prepared audio unavailable");
  }
  const blob = await response.blob();
  checkSession();
  if (blob.size !== size) throw new Error("Prepared audio unavailable");
  return blob;
}
