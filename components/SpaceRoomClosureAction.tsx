"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { authMaybe } from "@/lib/firebase";

export default function SpaceRoomClosureAction({ spaceId, closed }: { spaceId: string; closed: boolean }) {
  const t = useTranslations("spaces.roomClosure");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function changeClosure() {
    const user = authMaybe?.currentUser;
    if (!user || saving || (!closed && !window.confirm(t("confirmClose")))) return;
    setSaving(true);
    setError(false);
    try {
      const token = await user.getIdToken();
      if (authMaybe?.currentUser?.uid !== user.uid) return;
      const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/closure`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: closed ? "reopen" : "close" }),
      });
      if (!response.ok) setError(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={() => void changeClosure()} disabled={saving}
        className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50">
        {t(saving ? "saving" : closed ? "reopen" : "close")}
      </button>
      {error ? <p role="alert" className="mb-0 mt-2 text-sm text-red-700">{t("failed")}</p> : null}
    </div>
  );
}
