import { speechHeaders } from "@/lib/audio/headers.client";

export async function roomRequest<T>(url: string, signal?: AbortSignal, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    headers: await speechHeaders(),
    cache: "no-store",
    signal,
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "unavailable");
  return data as T;
}
