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
