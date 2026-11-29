"use client";

import { useTranslations } from "next-intl";

export default function SpaceRoomClosedNotice({ teaching = false }: { teaching?: boolean }) {
  const t = useTranslations("spaces.roomClosure");
  return (
    <p role="status" className="my-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
      {t(teaching ? "teacherNotice" : "studentNotice")}
    </p>
  );
}
