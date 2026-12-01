"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { auth } from "@/lib/firebase";

type TeacherSpaceSchool = {
  uid: string;
  id: string;
  name: string;
  allowPupilCodeAccess: boolean;
};

export function useTeacherSpaceSchool(user: User | null, schoolId: string | null) {
  return useTeacherSpaceSchoolLookup(user, schoolId).school;
}

export function useTeacherSpaceSchoolLookup(user: User | null, schoolId: string | null) {
  const [result, setResult] = useState<{ user: User; id: string; school: TeacherSpaceSchool | null } | null>(null);

  useEffect(() => {
    if (!user || user.isAnonymous || !schoolId) return;
    const controller = new AbortController();

    async function load(current: User, id: string) {
      const token = await current.getIdToken();
      if (controller.signal.aborted || auth.currentUser !== current) return;
      const response = await fetch("/api/teacher/spaces/school", {
        headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
      });
      const data = response.ok ? await response.json() : null;
      if (controller.signal.aborted || auth.currentUser !== current) return;

      const school = data?.school?.id === id && typeof data.school.name === "string"
        ? { uid: current.uid, id, name: data.school.name, allowPupilCodeAccess: data.school.allowPupilCodeAccess !== false }
        : null;
      setResult({ user: current, id, school });
    }

    void load(user, schoolId).catch(() => {
      if (!controller.signal.aborted && auth.currentUser === user) setResult({ user, id: schoolId, school: null });
    });
    return () => controller.abort();
  }, [user, schoolId]);

  const currentResult = result?.user === user && result.id === schoolId ? result : null;
  return {
    school: currentResult?.school ?? null,
    loading: Boolean(user && !user.isAnonymous && schoolId && !currentResult),
  };
}
