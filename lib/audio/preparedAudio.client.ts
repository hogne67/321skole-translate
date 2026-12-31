import { getAuth } from "firebase/auth";
import { speechHeaders } from "./headers.client";
import { maxPreparedSpaceAudioBytes, preparedSpaceAudioSizeHeader, preparedSpaceAudioText, preparedSpaceAudioTypes } from "./preparedSpaceAudio";

export async function readPreparedAudioBlob(response: Response): Promise<Blob | null> {
  if (response.status === 204) return null;
  const size = Number(response.headers.get(preparedSpaceAudioSizeHeader));
  const contentType = response.headers.get("content-type");
  if (response.status !== 200 || !preparedSpaceAudioTypes.some(type => type === contentType)
    || !Number.isSafeInteger(size) || size <= 0 || size > maxPreparedSpaceAudioBytes) {
    await response.body?.cancel();
    throw new Error("Prepared audio response rejected");
  }
  const blob = await response.blob();
  if (blob.size !== size) throw new Error("Prepared audio size mismatch");
  return blob;
}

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
  const blob = await readPreparedAudioBlob(response);
  checkSession();
  return blob;
}
