import { decodeGuide, encodeGuide, type Guide } from "./guide";
import { guideLanguage } from "./localization";
import { restoreExplorePlan, type ExplorePlan } from "./generation";
import { reconcileReviews, type Reviews } from "./reviews";

const METADATA = "drafts";
const CONTENT = "guides";

export type LocalExploreDraft = {
  id: string;
  title: string;
  updatedAt: number;
  revision: string;
};

type StoredDraft = LocalExploreDraft & { owner: string };

function request<T>(operation: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

async function database<T>(run: (db: IDBDatabase) => Promise<T>) {
  const opening = indexedDB.open("321explore-teacher-drafts", 1);
  opening.onupgradeneeded = () => {
    opening.result.createObjectStore(METADATA, { keyPath: ["owner", "id"] }).createIndex("owner", "owner");
    opening.result.createObjectStore(CONTENT);
  };
  const db = await request(opening);
  try {
    return await run(db);
  } finally {
    db.close();
  }
}

function completion(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("Draft write aborted"));
  });
}

export async function listLocalDrafts(owner: string): Promise<LocalExploreDraft[]> {
  return database(async db => {
    const rows: StoredDraft[] = await request(db.transaction(METADATA).objectStore(METADATA).index("owner").getAll(owner));
    return rows.sort((a, b) => b.updatedAt - a.updatedAt);
  });
}

export async function openLocalDraft(owner: string, id: string) {
  return database(async db => {
    const transaction = db.transaction([METADATA, CONTENT]);
    const [draft, data] = await Promise.all([
      request<StoredDraft | undefined>(transaction.objectStore(METADATA).get([owner, id])),
      request<{ guide: string; languages: string[]; explicitLanguages?: true; plan?: ExplorePlan; reviews?: Reviews } | undefined>(transaction.objectStore(CONTENT).get([owner, id])),
    ]);
    if (!draft || !data) throw new Error("Draft unavailable");
    const guide = decodeGuide(data.guide);
    const codes = data.explicitLanguages ? data.languages : [...data.languages, ...Object.keys(guide.translations ?? {})];
    const languages = [...new Set(codes)].filter(code => code !== guide.language && guideLanguage(code));
    const reviews = reconcileReviews(guide, guide, data.reviews ?? {});
    return { draft, guide, languages, plan: restoreExplorePlan(data.plan), reviews };
  });
}

export async function saveLocalDraft(owner: string, guide: Guide, languages: string[], previous: LocalExploreDraft | null, plan: ExplorePlan, reviews: Reviews = {}) {
  const data = { guide: encodeGuide(guide), languages, explicitLanguages: true, plan, reviews };
  const draft: StoredDraft = {
    id: previous?.id ?? crypto.randomUUID(),
    title: guide.title.trim(),
    updatedAt: Date.now(),
    revision: crypto.randomUUID(),
    owner,
  };
  return database(async db => {
    const key = [owner, draft.id];
    const transaction = db.transaction([METADATA, CONTENT], "readwrite");
    const done = completion(transaction);
    const metadata = transaction.objectStore(METADATA);
    const current = metadata.get(key);
    let conflict = false;
    current.onsuccess = () => {
      if (current.result?.revision !== previous?.revision) {
        conflict = true;
        transaction.abort();
        return;
      }
      metadata.put(draft);
      transaction.objectStore(CONTENT).put(data, key);
    };
    await done.catch(error => {
      if (conflict) throw new Error("draft_conflict");
      throw error;
    });
    return draft;
  });
}
