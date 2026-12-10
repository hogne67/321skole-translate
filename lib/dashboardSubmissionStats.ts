// lib/dashboardSubmissionStats.ts
import { collection, getDocs, getDocsFromServer, query, where, type DocumentData, type Firestore } from "firebase/firestore";
import { getSpaceOwnerUid } from "@/lib/security/spaceOwnership";
import { getOwnedSpaceSnapshots, type OwnedSpaceSnapshot } from "@/lib/security/ownedSpaces.client";
import { getSubmissionStatus, type SubmissionStatusSource } from "@/lib/submissions/status";
import { isSpaceRoomArchived } from "@/lib/spaceRoomClosure";
import { listStudentContentMemberships, loadStudentContentRoom, type StudentContentTask } from "@/lib/studentContentTasks";

export type SubmissionDashboardStats = {
  total: number;
  draft: number;
  submitted: number;
  needsWork: number;
  approved: number;
  other: number;
};

export const studentDashboardTaskGroups = ["todo", "submitted", "needsWork", "approved"] as const;
export type StudentDashboardTaskGroup = (typeof studentDashboardTaskGroups)[number];
type StudentDashboardTask = StudentContentTask & { roomTitle: string | null };

export type StudentDashboardStatsResult = {
  tasksByStatus: Record<StudentDashboardTaskGroup, StudentDashboardTask[]>;
  spaceCount: number;
  incomplete: boolean;
};

const dashboardGroupByTaskStatus: Record<StudentContentTask["status"], StudentDashboardTaskGroup> = {
  todo: "todo",
  draft: "todo",
  planningReviewed: "todo",
  submitted: "submitted",
  planningSubmitted: "submitted",
  needsWork: "needsWork",
  reviewed: "approved",
};

export type TeacherDashboardStatsResult = {
  stats: SubmissionDashboardStats;
  spaceCount: number;
};

function emptyStats(): SubmissionDashboardStats {
  return {
    total: 0,
    draft: 0,
    submitted: 0,
    needsWork: 0,
    approved: 0,
    other: 0,
  };
}

function normalizeStatus(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return "";

  const compact = raw.replace(/[\s_-]+/g, "");

  if (compact === "needswork") return "needs_work";
  if (compact === "needwork") return "needs_work";
  if (compact === "reviewed") return "reviewed";
  if (compact === "approved") return "approved";
  if (compact === "ok") return "approved";
  if (compact === "submitted") return "submitted";
  if (compact === "planningsubmitted") return "submitted";
  if (compact === "planningreviewed") return "approved";
  if (compact === "draft") return "draft";
  if (compact === "rejected") return "rejected";

  return raw;
}

function addStatus(stats: SubmissionDashboardStats, status: unknown) {
  const normalized = normalizeStatus(status);

  stats.total += 1;

  if (normalized === "draft") {
    stats.draft += 1;
    return;
  }

  if (normalized === "submitted") {
    stats.submitted += 1;
    return;
  }

  if (normalized === "needs_work") {
    stats.needsWork += 1;
    return;
  }

  if (normalized === "reviewed" || normalized === "approved") {
    stats.approved += 1;
    return;
  }

  stats.other += 1;
}

function isActiveSpace(data: DocumentData): boolean {
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : "";
  return !isSpaceRoomArchived(data) && data.archived !== true
    && data.isOpen !== false && status !== "archived" && status !== "removed";
}

function isActiveAssignment(data: DocumentData): boolean {
  const status = normalizeStatus(data.status);
  return status !== "archived" && status !== "draft" && data.archived !== true;
}

type DashboardSubmission = SubmissionStatusSource & { archived?: unknown; studentArchived?: unknown };

function isVisibleSubmission(data: DashboardSubmission): boolean {
  return normalizeStatus(getSubmissionStatus(data)) !== "draft" && data.archived !== true && data.studentArchived !== true;
}

export function summarizeSubmissionStatuses(submissions: DashboardSubmission[], includeDrafts = false): SubmissionDashboardStats {
  const stats = emptyStats();
  for (const submission of submissions) {
    if (!includeDrafts && !isVisibleSubmission(submission)) continue;
    addStatus(stats, getSubmissionStatus(submission));
  }
  return stats;
}

async function getActiveTeacherSpaces(
  db: Firestore,
  teacherUid: string
): Promise<OwnedSpaceSnapshot[]> {
  const batches = [await getOwnedSpaceSnapshots(db, teacherUid)];

  const byId = new Map<string, OwnedSpaceSnapshot>();
  for (const docSnap of batches.flat()) {
    const data = docSnap.data();
    if (getSpaceOwnerUid(data) !== teacherUid) continue;
    if (!isActiveSpace(data)) continue;
    byId.set(docSnap.id, docSnap);
  }

  return Array.from(byId.values());
}

async function countNestedSubmissionsForTask(
  db: Firestore,
  stats: SubmissionDashboardStats,
  path: [string, string, string, string]
) {
  const snap = await getDocs(collection(db, path[0], path[1], path[2], path[3], "submissions"));
  const taskStats = summarizeSubmissionStatuses(snap.docs.map((docSnap) => docSnap.data()));
  for (const key of Object.keys(stats) as (keyof SubmissionDashboardStats)[]) stats[key] += taskStats[key];
}

export async function getStudentDashboardStats(
  db: Firestore,
  uid: string,
  isAnonymous = false,
): Promise<StudentDashboardStatsResult> {
  const snapshot = await getDocsFromServer(query(collection(db, "spaceMembers"), where("uid", "==", uid)));
  const memberships = listStudentContentMemberships(snapshot.docs.filter((row) => !row.metadata.hasPendingWrites), uid, isAnonymous);
  const rooms = await Promise.allSettled(
    memberships.map((membership) => loadStudentContentRoom(db, membership, uid, { includeArchived: false })),
  );
  const tasksByStatus: StudentDashboardStatsResult["tasksByStatus"] = { todo: [], submitted: [], needsWork: [], approved: [] };
  let spaceCount = 0;
  let incomplete = false;

  for (const result of rooms) {
    if (result.status === "rejected") {
      incomplete = true;
      continue;
    }
    const room = result.value;
    if (!room) continue;
    spaceCount += 1;

    for (const task of room.tasks) {
      const group = dashboardGroupByTaskStatus[task.status];
      if (room.closed && (group === "todo" || group === "needsWork")) continue;
      tasksByStatus[group].push({ ...task, roomTitle: room.title });
    }
  }

  for (const tasks of Object.values(tasksByStatus)) {
    tasks.sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity) || b.updatedAt - a.updatedAt || a.href.localeCompare(b.href));
  }

  return { tasksByStatus, spaceCount, incomplete };
}

export async function getTeacherDashboardStats(
  db: Firestore,
  teacherUid: string
): Promise<TeacherDashboardStatsResult> {
  const stats = emptyStats();

  const spaces = await getActiveTeacherSpaces(db, teacherUid);

  if (spaces.length === 0) {
    return {
      stats,
      spaceCount: 0,
    };
  }

  await Promise.all(
    spaces.map(async (spaceSnap) => {
      const spaceId = spaceSnap.id;
      const [lessonsSnap, writingSnap] = await Promise.all([
        getDocs(collection(db, "spaces", spaceId, "lessons")),
        getDocs(collection(db, "spaces", spaceId, "writingActivities")),
      ]);

      const tasks = [
        ...lessonsSnap.docs
          .filter((docSnap) => isActiveAssignment(docSnap.data()))
          .map((docSnap) => ["spaces", spaceId, "lessons", docSnap.id] as [string, string, string, string]),
        ...writingSnap.docs
          .filter((docSnap) => isActiveAssignment(docSnap.data()))
          .map((docSnap) => ["spaces", spaceId, "writingActivities", docSnap.id] as [string, string, string, string]),
      ];

      await Promise.all(tasks.map((path) => countNestedSubmissionsForTask(db, stats, path)));
    })
  );

  return {
    stats,
    spaceCount: spaces.length,
  };
}
