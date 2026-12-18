import { auth } from "@/lib/firebase";

export async function libraryRequest<T>(uid: string, params: Record<string, string>, method = "GET", signal?: AbortSignal): Promise<T> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || user.uid !== uid) throw new Error("unauthenticated");
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw new Error("unauthenticated");
  const response = await fetch("/api/explore/library?" + new URLSearchParams(params), {
    method, signal, cache: "no-store", headers: { Authorization: "Bearer " + token },
  });
  const result = await response.json();
  if (auth.currentUser !== user) throw new Error("unauthenticated");
  if (!response.ok) throw new Error(result.error || "unavailable");
  return result;
}
