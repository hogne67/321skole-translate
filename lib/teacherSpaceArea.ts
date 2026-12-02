export type TeacherSpaceArea = "private" | "school" | "shared";
export type TeacherSpaceCreationArea = Exclude<TeacherSpaceArea, "shared">;

export function activeTeacherSchoolId(profile?: { schoolId?: unknown; schoolStatus?: unknown } | null) {
  const schoolId = profile?.schoolId;
  return profile?.schoolStatus === "active" && typeof schoolId === "string" && schoolId
    && schoolId.trim() === schoolId && !schoolId.includes("/") ? schoolId : null;
}

export function supportsRoomAccountRequests(room: {
  schoolId?: unknown; deletedAt?: unknown; archived?: unknown; status?: unknown; kind?: unknown;
}) {
  return !room.deletedAt && room.archived !== true
    && !(typeof room.status === "string" && room.status.trim().toLowerCase() === "archived")
    && room.kind !== "family" && room.kind !== "parent_group"
    && (room.schoolId == null || (typeof room.schoolId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(room.schoolId)));
}

export function canReviewRoomAccountRequests(schoolId: string | null, profile?: {
  role?: unknown; schoolId?: unknown; schoolStatus?: unknown; schoolRole?: unknown;
} | null) {
  return schoolId
    ? profile?.schoolId === schoolId && profile.schoolStatus === "active"
      && (profile.schoolRole === "school_teacher" || profile.schoolRole === "school_admin")
    : profile?.role === "teacher";
}

export function teacherSpaceArea(schoolId: unknown, activeSchoolId: string | null): TeacherSpaceArea {
  if (schoolId == null) return "private";
  return schoolId === activeSchoolId ? "school" : "shared";
}
