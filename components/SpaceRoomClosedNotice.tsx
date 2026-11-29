"use client";

import { useTranslations } from "next-intl";

export default function SpaceRoomClosedNotice({ archived = false, teaching = false }: { archived?: boolean; teaching?: boolean }) {
  const t = useTranslations("spaces.roomClosure");
  const label = archived
    ? (teaching ? "teacherArchivedNotice" : "studentArchivedNotice")
    : (teaching ? "teacherNotice" : "studentNotice");
  return (
    <p role="status" className="my-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
      {t(label)}
    </p>
  );
}
