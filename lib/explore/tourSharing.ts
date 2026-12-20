/** Only the owner receives the link token and the private source revision together. */
export type TourShare = {
  token: string;
  revision: string;
  sourceRevision: string;
  updatedAt: number;
};

export type SharedTourManifest = { revision: string; bytes: number; parts: number };

export const validShareToken = (token: string) =>
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(token);

// The stop is a destination within the public tour. Use the guide’s pin IDs,
// including "start" and IDs in older imported tours.
const validStopId = (value: string) => /^[a-z0-9-]{1,64}$/i.test(value);

export function parseTourFragment(fragment: string): { token: string; stopId?: string } | null {
  const parts = fragment.split("/", 3);
  const [token, stopId] = parts;
  if (!validShareToken(token)) return null;
  if (parts.length === 1) return { token };
  if (parts.length !== 2 || !validStopId(stopId)) return null;
  return { token, stopId };
}

export function tourShareFragment(token: string, stopId?: string) {
  if (!validShareToken(token) || (stopId !== undefined && !validStopId(stopId))) throw new Error("invalid_link");
  return stopId === undefined ? token : token + "/" + stopId;
}
