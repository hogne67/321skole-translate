import { parseTourFragment } from "./tourSharing";

export type ScanError = "invalid" | "other" | "missing";

// Only read the destination. Never follow, fetch or log the scanned URL.
export function readStopCode(value: string, origin: string, token: string, stops: readonly { id: string }[]):
  { stopId: string } | { error: ScanError } {
  if (value.length > 512 || !value.startsWith(origin + "/")) return { error: "invalid" };
  const match = /^\/(?:nb|en|pt)\/tur#([^\s#]+)$/.exec(value.slice(origin.length));
  const link = match && parseTourFragment(match[1]);
  if (!link?.stopId) return { error: "invalid" };
  if (link.token !== token) return { error: "other" };
  const id = link.stopId;
  return stops.some(stop => stop.id === id) ? { stopId: id } : { error: "missing" };
}

export function withVisit(previous: ReadonlySet<string>, id: string): ReadonlySet<string> {
  return previous.has(id) ? previous : new Set(previous).add(id);
}
