import { createHash } from "node:crypto";

// Only the staging prefix is covered by the bucket's one-day lifecycle rule.
// Never move saved revisions or shared Space media into that namespace.
export function tourStoragePaths(uid: string, id: string) {
  const owner = createHash("sha256").update(uid).digest("hex");
  return {
    saved: (revision: string) => `outdoor-tours/${owner}/${id}/${revision}.json`,
    pending: (upload: string, index: number) => `outdoor-tour-pending-v1/${owner}/${id}/${upload}/${index}.part`,
  };
}
