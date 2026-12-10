"use client";

import { createContext, useEffect, useId, useRef, useState } from "react";
import { collection, onSnapshot, query, Timestamp, where, type QueryDocumentSnapshot } from "firebase/firestore";
import { AccountMenuButton } from "@/components/AccountMenuButton";
import { useTranslations } from "next-intl";
import { SpacePupilSession } from "@/components/SpacePupilIdentity";
import { auth, db } from "@/lib/firebase";
import { isStudentCodeMembership, listStudentContentMemberships } from "@/lib/studentContentTasks";
import { readLastStudentSpaceId } from "@/lib/studentLastSpace";

type ConfirmedSpacePupil = { uid: string; status: "active"; spaceId: string; name: string };
type PupilCodeChange = { uid: string; status: "code_changed" };

export const SpacePupilContext = createContext<ConfirmedSpacePupil | PupilCodeChange | null>(null);

function schoolCodeWasChanged(rows: QueryDocumentSnapshot[], uid: string) {
  const schoolRooms = rows.filter((row) => {
    const member = row.data();
    return member.uid === uid && member.role === "student" && member.schoolPupilCodeAccess === true
      && typeof member.spaceId === "string" && row.id === `${member.spaceId}_${uid}`;
  });
  const updatedAt = (row: QueryDocumentSnapshot) => {
    const value = row.get("updatedAt");
    return value instanceof Timestamp ? value.toMillis() : 0;
  };
  const latest = schoolRooms.sort((a, b) => updatedAt(b) - updatedAt(a))[0]?.data();
  return latest?.status === "school_code_rotated" && latest.active === false && latest.archived === true;
}

export function useSpacePupilAccess(uid: string | null, currentRoomId: string | null) {
  const [confirmed, setConfirmed] = useState<{
    uid: string;
    pupils: ConfirmedSpacePupil[];
    codeChange: PupilCodeChange | null;
  } | null>(null);
  useEffect(() => {
    if (!uid) return;
    const update = (pupils: ConfirmedSpacePupil[], codeWasChanged = false) => {
      if (auth.currentUser?.uid === uid && auth.currentUser.isAnonymous) {
        setConfirmed({ uid, pupils, codeChange: codeWasChanged ? { uid, status: "code_changed" } : null });
      }
    };
    const memberships = query(collection(db, "spaceMembers"), where("uid", "==", uid));
    return onSnapshot(memberships, { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.metadata.fromCache) {
        update([]);
        return;
      }
      const rows = snapshot.docs.filter((row) => !row.metadata.hasPendingWrites && isStudentCodeMembership(row.data()));
      const aliases = new Map(rows.map((row) => [row.id, row.get("displayName")]));
      const pupils = listStudentContentMemberships(rows, uid, true).map(({ spaceId }): ConfirmedSpacePupil => {
        const alias = aliases.get(`${spaceId}_${uid}`);
        return { uid, status: "active", spaceId, name: typeof alias === "string" ? alias.trim() : "" };
      });
      update(pupils, pupils.length === 0 && schoolCodeWasChanged(rows, uid));
    }, () => update([]));
  }, [uid]);

  if (!uid || confirmed?.uid !== uid) return null;
  if (!confirmed.pupils.length) return confirmed.codeChange;
  const preferredRoomId = currentRoomId ?? readLastStudentSpaceId();
  return confirmed.pupils.find(({ spaceId }) => spaceId === preferredRoomId) ?? confirmed.pupils[0];
}

export default function SpacePupilMenu({ name }: { name: string }) {
  const t = useTranslations("topNav");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div ref={root} className="sm:relative" onKeyDown={(event) => {
      if (!open || event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }}>
      <AccountMenuButton ref={trigger} open={open} panelId={panelId} onClick={() => setOpen((previous) => !previous)} />
      <div id={panelId} hidden={!open} className="absolute right-3 top-full z-50 mt-2 w-72 max-w-[calc(100vw_-_2rem)] rounded-xl border border-solid border-slate-200 bg-white shadow-xl sm:right-0">
        {open ? <>
          <p className="m-0 px-4 pb-2 pt-3 text-sm font-semibold text-slate-600">{t("studentCodeAccess")}</p>
          <SpacePupilSession name={name} returnToContent allowPersonalSignOut />
        </> : null}
      </div>
    </div>
  );
}
