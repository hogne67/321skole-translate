import "server-only";

import { randomUUID } from "node:crypto";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebaseAdmin";
import { libraryAudioPilotEnabled } from "./libraryAudioPilot.server";
import { LibraryPernilleAzureError } from "./libraryPernilleAzure.server";
import { libraryPernillePolicy, localLibraryPernilleObject, resolveLocalLibraryPernilleSource } from "./libraryPernilleQueue.server";
import { maxPreparedSpaceAudioBytes } from "./preparedSpaceAudio";
import { preparedAudioDigest, privatePreparedAudioBucket } from "./privatePreparedAudio.server";

const jobsPath = "libraryPernillePilotJobs";
const linksPath = "libraryPernillePilotPublications";
const budgetPath = "libraryPernillePilotBudgets/first-cohort";
const approvedCapMicroNok = 10_000_000;
const maxParallel = 2;

function budgetNumber(snapshot: DocumentSnapshot, key: string) {
  const value = snapshot.get(key);
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

type Claim = { jobId: string; attemptId: string; publicationId: string; text: string; reserved: number };
type JobResult = "ready" | "empty" | "inactive" | "paused" | "budget" | "busy" | "stale-source" | "unknown";

function enabled() {
  return process.env.LOCAL_LIBRARY_PERNILLE_QUEUE === "true" && libraryAudioPilotEnabled();
}

async function claimPernilleJob(): Promise<Claim | JobResult> {
  const { db } = getAdmin();
  const budgetRef = db.doc(budgetPath);
  const attemptId = randomUUID();
  return db.runTransaction(async tx => {
    const budget = await tx.get(budgetRef);
    if (budget.get("state") !== "running") return "paused";
    const cap = budgetNumber(budget, "capMicroNok");
    const reservedSum = budgetNumber(budget, "reservedMicroNok");
    const completedSum = budgetNumber(budget, "estimatedBilledMicroNok");
    const active = budgetNumber(budget, "active");
    const rate = budgetNumber(budget, "rateMicroNokPerMillion");
    if (cap === null || cap > approvedCapMicroNok || reservedSum === null || completedSum === null
      || active === null || rate === null || rate === 0) return "budget";
    if (active > 0) {
      const activeJobs = await tx.get(db.collection(jobsPath).where("state", "==", "dispatching").limit(maxParallel + 1));
      const stale = activeJobs.docs.filter(doc => {
        const started = doc.get("startedAt")?.toMillis?.();
        return !Number.isFinite(started) || started < Date.now() - 10 * 60 * 1000;
      });
      if (activeJobs.size !== active || stale.length) {
        for (const doc of stale) tx.update(doc.ref, { state: "unknown", reason: "worker-timeout", finishedAt: FieldValue.serverTimestamp() });
        tx.update(budgetRef, { state: "paused", active: Math.max(0, active - stale.length) });
        return "paused";
      }
    }
    if (active >= maxParallel) return "busy";
    const permitted = budget.get("permittedRenditions");
    if (!Array.isArray(permitted)) return "paused";

    let job;
    for (const priority of [0, 1, 2, 3]) {
      const result = await tx.get(db.collection(jobsPath).where("state", "==", "queued").where("priority", "==", priority).limit(150));
      job = result.docs.find(doc => permitted.includes(doc.id));
      if (job) break;
    }
    if (!job) return "empty";
    if (!/^[a-f0-9]{64}$/.test(job.id) || job.get("policy") !== libraryPernillePolicy) return "paused";

    const links = await tx.get(db.collection(linksPath).where("renditionId", "==", job.id).limit(40));
    let claim: Claim | undefined;
    for (const link of links.docs) {
      const source = await resolveLocalLibraryPernilleSource(tx, link);
      if (!source || source.renditionId !== job.id || source.characterCount !== job.get("characterCount")) continue;
      const reserved = Math.ceil(source.characterCount * rate / 1_000_000);
      if (!Number.isSafeInteger(reserved) || completedSum + reservedSum + reserved > cap) return "budget";
      claim = { jobId: job.id, attemptId, publicationId: link.id, text: source.text, reserved };
      break;
    }
    if (!claim) {
      tx.update(job.ref, { state: "stale-source", finishedAt: FieldValue.serverTimestamp() });
      return "stale-source";
    }
    // This is persisted before calling the generator. A process restart may not send this job again.
    tx.update(job.ref, {
      state: "dispatching", attemptId, reservedMicroNok: claim.reserved, startedAt: FieldValue.serverTimestamp(),
    });
    tx.update(budgetRef, { active: active + 1, reservedMicroNok: reservedSum + claim.reserved });
    return claim;
  });
}

function hasPernilleMp3Frames(bytes: Buffer) {
  if (bytes.length < 900 || bytes.length > maxPreparedSpaceAudioBytes) return false;
  const searchLimit = Math.min(bytes.length - 900, 32768);
  for (let i = 0; i <= searchLimit; ++i) {
    let offset = i;
    let frames = 0;
    for (; frames < 3; ++frames) {
      if (bytes[offset] !== 0xff || (bytes[offset + 1] & 0xfe) !== 0xf2 || (bytes[offset + 2] & 0xfc) !== 0xa4) break;
      offset += 288 + ((bytes[offset + 2] >> 1) & 1);
    }
    if (frames === 3) return true;
  }
  return false;
}

async function parkUnknown(claim: Claim, reason: "synthesis" | "audio-format" | "storage-or-commit", httpStatus?: number) {
  const { db } = getAdmin();
  const jobRef = db.doc(`${jobsPath}/${claim.jobId}`);
  await db.runTransaction(async tx => {
    const job = await tx.get(jobRef);
    if (job.get("state") !== "dispatching" || job.get("attemptId") !== claim.attemptId) return;
    tx.update(jobRef, {
      state: "unknown", reason, ...(httpStatus === undefined ? {} : { httpStatus }), finishedAt: FieldValue.serverTimestamp(),
    });
    tx.update(db.doc(budgetPath), { state: "paused", active: FieldValue.increment(-1) });
  });
}

export async function runOneLocalLibraryPernilleJob(synthesize: (text: string) => Promise<Buffer>): Promise<JobResult> {
  if (!enabled()) return "inactive";
  const claim = await claimPernilleJob();
  if (typeof claim === "string") return claim;

  let reason: Parameters<typeof parkUnknown>[1] = "synthesis";
  try {
    const bytes = await synthesize(claim.text);
    reason = "audio-format";
    if (!hasPernilleMp3Frames(bytes)) throw new Error("Invalid Pernille MP3");
    reason = "storage-or-commit";
    const db = getAdmin().db;
    const object = privatePreparedAudioBucket().file(localLibraryPernilleObject(claim.jobId));
    await object.save(bytes, {
      resumable: false, preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { contentType: "audio/mpeg", cacheControl: "private,no-store" },
    });
    const [metadata] = await object.getMetadata();
    if (!metadata.generation) throw new Error("Missing audio generation");

    return await db.runTransaction(async tx => {
      const job = await tx.get(db.doc(`${jobsPath}/${claim.jobId}`));
      if (job.get("state") !== "dispatching" || job.get("attemptId") !== claim.attemptId) return "unknown";
      const link = await tx.get(db.doc(`${linksPath}/${claim.publicationId}`));
      const currentSource = await resolveLocalLibraryPernilleSource(tx, link);
      const stillCurrent = currentSource?.renditionId === claim.jobId;
      tx.update(job.ref, {
        state: stillCurrent ? "ready" : "stale-source",
        digest: preparedAudioDigest(bytes), size: bytes.length, contentType: "audio/mpeg",
        generation: String(metadata.generation), finishedAt: FieldValue.serverTimestamp(),
      });
      tx.update(db.doc(budgetPath), {
        active: FieldValue.increment(-1),
        reservedMicroNok: FieldValue.increment(-claim.reserved),
        estimatedBilledMicroNok: FieldValue.increment(claim.reserved),
      });
      // A private object from a stale source is deliberately not served.
      return stillCurrent ? "ready" : "stale-source";
    });
  } catch (error) {
    await parkUnknown(claim, reason, error instanceof LibraryPernilleAzureError ? error.status : undefined);
    return "unknown";
  }
}

export async function runLocalLibraryPernilleBatch(limit: number, synthesize: (text: string) => Promise<Buffer>) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) throw new Error("Invalid Pernille batch size");
  const outcomes: JobResult[] = [];
  while (outcomes.length < limit) {
    const outcome = await runOneLocalLibraryPernilleJob(synthesize);
    outcomes.push(outcome);
    if (outcome !== "ready" && outcome !== "stale-source") break;
  }
  return outcomes;
}
