"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { collection, onSnapshot, orderBy, query, Timestamp, where } from "firebase/firestore";
import { useNow, useTranslations } from "next-intl";
import { db } from "@/lib/firebase";
import { isPendingCodeAdmission, useNamedSpaceAdmissionRequests } from "@/lib/spaceAdmissionRequests.client";

type CodeRequest = { expiresAt?: number };

type BadgeProps = {
  spaceId: string;
  user: User;
  showAccountRequests: boolean;
  showCodeRequests: boolean;
  roomClosed?: boolean;
  codeRequests?: ReadonlyArray<CodeRequest>;
};

export default function SpacePendingAdmissionBadge(props: BadgeProps) {
  if (props.roomClosed || !(props.showAccountRequests || props.showCodeRequests)) return null;
  return <PendingAdmissionCount key={`${props.user.uid}:${props.spaceId}:${props.showAccountRequests}:${props.showCodeRequests}`} {...props} />;
}

function PendingAdmissionCount({ spaceId, user, showAccountRequests, showCodeRequests, codeRequests }: BadgeProps) {
  const t = useTranslations("teacherMembers.approval");
  const { rows: namedRequests } = useNamedSpaceAdmissionRequests(spaceId, user, showAccountRequests);
  const [roomCodeRequests, setRoomCodeRequests] = useState<CodeRequest[]>([]);
  const subscribeToCodes = showCodeRequests && codeRequests === undefined;

  useEffect(() => {
    if (!subscribeToCodes) return;
    const members = query(
      collection(db, "spaceMembers"),
      where("spaceId", "==", spaceId),
      where("archived", "==", false),
      orderBy("createdAt", "desc"),
    );
    return onSnapshot(members, { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache) return;
      setRoomCodeRequests(snapshot.docs.filter(doc => doc.get("status") === "pending_approval").map(doc => {
        const expiry: unknown = doc.get("approvalExpiresAt");
        return { expiresAt: expiry instanceof Timestamp ? expiry.toMillis() : undefined };
      }));
    }, () => setRoomCodeRequests([]));
  }, [spaceId, subscribeToCodes]);

  const codes = showCodeRequests ? codeRequests ?? roomCodeRequests : [];
  const now = useNow({ updateInterval: codes.some(row => row.expiresAt !== undefined) ? 8000 : undefined }).getTime();
  const count = namedRequests.filter(row => row.requestState === "pending").length
    + codes.filter(row => isPendingCodeAdmission(row, now)).length;
  if (!count) return null;

  return <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-bold leading-none text-amber-950">
    <span aria-hidden="true">{count}</span>
    <span className="sr-only">{t("pendingCount", { count })}</span>
  </span>;
}
