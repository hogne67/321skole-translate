"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";

const defaultRoomState = { closed: false, archived: false };

export function useSpaceRoomState(spaceId: string | undefined, uid: string | null | undefined) {
  const [observed, setObserved] = useState<{ spaceId: string; uid: string; closed: boolean; archived: boolean }>();
  useEffect(() => {
    if (!spaceId || !uid || auth.currentUser?.uid !== uid) return;
    return onSnapshot(doc(db, "spaces", spaceId), snapshot => {
      if (auth.currentUser?.uid !== uid) return;
      const room = snapshot.data();
      const archived = isSpaceRoomArchived(room);
      setObserved({ spaceId, uid, closed: archived || isSpaceRoomClosed(room), archived });
    }, () => {
      if (auth.currentUser?.uid === uid) setObserved({ spaceId, uid, ...defaultRoomState });
    });
  }, [spaceId, uid]);
  return observed && observed.spaceId === spaceId && observed.uid === uid ? observed : defaultRoomState;
}

export function useSpaceRoomClosed(spaceId: string | undefined, uid: string | null | undefined): boolean {
  return useSpaceRoomState(spaceId, uid).closed;
}
