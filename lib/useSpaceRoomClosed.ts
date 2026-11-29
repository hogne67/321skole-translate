"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { isSpaceRoomClosed } from "@/lib/spaceRoomClosure";

export function useSpaceRoomClosed(spaceId: string | undefined, uid: string | null | undefined): boolean {
  const [observed, setObserved] = useState<{ spaceId: string; uid: string; closed: boolean }>();
  useEffect(() => {
    if (!spaceId || !uid || auth.currentUser?.uid !== uid) return;
    return onSnapshot(doc(db, "spaces", spaceId), snapshot => {
      if (auth.currentUser?.uid === uid) setObserved({ spaceId, uid, closed: isSpaceRoomClosed(snapshot.data()) });
    }, () => {
      if (auth.currentUser?.uid === uid) setObserved({ spaceId, uid, closed: false });
    });
  }, [spaceId, uid]);
  return !!observed && observed.spaceId === spaceId && observed.uid === uid && observed.closed;
}
