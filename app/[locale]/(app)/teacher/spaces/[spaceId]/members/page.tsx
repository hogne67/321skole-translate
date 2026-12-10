"use client";

import { Suspense, useSyncExternalStore } from "react";
import { useParams, useSearchParams } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import SpaceMembersContent, { type MemberView } from "@/components/SpaceMembersContent";

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function currentHash() {
  return window.location.hash;
}

function serverHash() {
  return "";
}

function readMemberView(tab: string | null, hash: string): MemberView {
  if (tab === "add" || tab === "admissions" || tab === "members") return tab;
  if (hash === "#add-students") return "add";
  if (hash === "#access-requests") return "admissions";
  return "members";
}

export default function TeacherSpaceMembersPage() {
  return (
    <AuthGate>
      <Suspense>
        <Inner />
      </Suspense>
    </AuthGate>
  );
}

function Inner() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const requestedTab = useSearchParams().get("tab");
  const hash = useSyncExternalStore(subscribeToHash, currentHash, serverHash);
  return <SpaceMembersContent spaceId={spaceId} view={readMemberView(requestedTab, hash)} hash={hash} />;
}
