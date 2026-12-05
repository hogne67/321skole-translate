"use client";

import { Check, Handshake, Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { FAMILY_GREETING_REPLIES, readFamilyGreetingReply, type FamilyGreetingReply } from "@/lib/familyDevice";

const icons = { thanks: Heart, together: Handshake };
const thanksReply = ["thanks"] as const;

export default function FamilyGreetingReplyButtons({ path, revision, reply, onRefresh, onSent, thanksOnly = false }: {
    path: string;
    revision: string;
    reply: FamilyGreetingReply | null;
    onRefresh: () => void;
    onSent?: () => void;
    thanksOnly?: boolean;
}) {
    const t = useTranslations("childAssignment.reply");
    const [sent, setSent] = useState<FamilyGreetingReply | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<"failed" | "changed" | null>(null);
    const request = useRef<AbortController | null>(null);
    useEffect(() => () => request.current?.abort(), []);
    const visibleReply = sent ?? reply;

    async function send(choice: FamilyGreetingReply) {
        if (request.current || visibleReply) return;
        const controller = new AbortController();
        request.current = controller;
        setSaving(true);
        setError(null);
        try {
            const res = await fetch(path, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ revision, reply: choice }),
                cache: "no-store",
                signal: controller.signal,
            });
            if (controller.signal.aborted) return;
            if (res.status === 409) {
                setError("changed");
                onRefresh();
                return;
            }
            if (res.status === 401 || res.status === 404) onRefresh();
            if (!res.ok) throw new Error("Reply unavailable");
            const { reply: value } = await res.json();
            const recorded = readFamilyGreetingReply(value);
            if (!recorded) throw new Error("Missing reply");
            if (!controller.signal.aborted) {
                setSent(recorded);
                onSent?.();
            }
        } catch {
            if (!controller.signal.aborted) setError("failed");
        } finally {
            request.current = null;
            if (!controller.signal.aborted) setSaving(false);
        }
    }

    return (
        <div className="mt-4 border-t border-amber-200 pt-3">
            {!visibleReply ? (
                <>
                    {!thanksOnly ? <p className="m-0 mb-2 text-sm font-bold text-amber-950">{t("prompt")}</p> : null}
                    <div className="flex flex-wrap gap-2">
                        {(thanksOnly ? thanksReply : FAMILY_GREETING_REPLIES).map((choice) => {
                            const Icon = icons[choice];
                            return (
                                <button key={choice} type="button" disabled={saving} onClick={() => void send(choice)} className="inline-flex min-h-12 max-w-full items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-left font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-60">
                                    <Icon aria-hidden="true" className="shrink-0" size={18} /> {t(thanksOnly ? "thanksButton" : choice)}
                                </button>
                            );
                        })}
                    </div>
                </>
            ) : null}
            <div role="status">
                {visibleReply ? (
                    <p className="m-0 flex items-start gap-2 text-sm font-bold text-emerald-900">
                        <Check aria-hidden="true" className="shrink-0" size={18} /> {t("sent", { reply: t(visibleReply) })}
                    </p>
                ) : saving ? <p className="m-0 mt-2 text-sm text-amber-950">{t("sending")}</p> : null}
            </div>
            {error ? <p role="alert" className="m-0 mt-2 text-sm font-bold text-rose-900">{t(error)}</p> : null}
        </div>
    );
}
