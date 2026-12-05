"use client";

import { ChevronDown, History, Star } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useChildRoomAccess } from "@/components/child/ChildRoomAccess";
import FamilyGreetingReplyButtons from "@/components/child/FamilyGreetingReplyButtons";
import { familyDeviceApi, type FamilyGreetingData, type FamilyGreetingSummary } from "@/lib/familyDevice";

type OpenGreeting =
    | { id: string; status: "loading" | "unavailable" | "error" }
    | { id: string; status: "ready"; data: FamilyGreetingData };

export default function FamilyGreetingHistory({ spaceId, greetings }: {
    spaceId: string;
    greetings: FamilyGreetingSummary[];
}) {
    const t = useTranslations("childSpace.greetingHistory");
    const format = useFormatter();
    const panelId = useId();
    const access = useChildRoomAccess();
    const [open, setOpen] = useState<OpenGreeting | null>(null);
    const request = useRef<AbortController | null>(null);

    useEffect(() => () => request.current?.abort(), []);

    if (access.mode !== "device" || greetings.length === 0) return null;
    const { refreshRoom } = access;
    const assignmentsApi = familyDeviceApi(spaceId) + "/assignments/";
    const unreadCount = greetings.filter(({ unread }) => unread).length;

    function closeGreeting() {
        request.current?.abort();
        setOpen(null);
    }

    async function openGreeting(id: string) {
        request.current?.abort();
        const controller = new AbortController();
        request.current = controller;
        const { signal } = controller;
        const assignmentApi = assignmentsApi + encodeURIComponent(id);
        setOpen({ id, status: "loading" });
        try {
            const response = await fetch(assignmentApi + "/greeting", { cache: "no-store", signal });
            if (signal.aborted) return;
            if (!response.ok) {
                setOpen({ id, status: response.status === 404 ? "unavailable" : "error" });
                if (response.status === 401) refreshRoom();
                return;
            }
            const data: FamilyGreetingData = await response.json();
            if (signal.aborted) return;
            setOpen({ id, status: "ready", data });

            if (data.unreadFeedbackRevision && !document.hidden) {
                void fetch(assignmentApi + "/feedback-read", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ revision: data.unreadFeedbackRevision }),
                    cache: "no-store",
                    signal,
                }).then((receipt) => {
                    if (!signal.aborted && (receipt.ok || receipt.status === 409)) refreshRoom();
                }).catch(() => {
                    // Opening the greeting again can retry the existing read receipt.
                });
            }
        } catch {
            if (!signal.aborted) setOpen({ id, status: "error" });
        }
    }

    return (
        <details className="group min-w-0 rounded-2xl border border-amber-200 bg-amber-50/60 p-2"
            onToggle={(event) => { if (!event.currentTarget.open) closeGreeting(); }}>
            <summary className="flex min-h-12 list-none items-center gap-2 rounded-xl bg-white px-3 py-2 font-bold text-amber-950 hover:bg-amber-100 [&::-webkit-details-marker]:hidden">
                <History aria-hidden="true" className="shrink-0" size={19} />
                <span className="min-w-0 flex-1">{t("title")}</span>
                {unreadCount > 0 ? <span className="shrink-0 text-xs font-semibold">{t("unreadCount", { count: unreadCount })}</span> : null}
                <ChevronDown aria-hidden="true" className="shrink-0 group-open:rotate-180" size={17} />
            </summary>

            <ul className="m-0 mt-2 grid list-none gap-2 p-0">
                {greetings.map(({ id, title, sentAt, excerpt, unread }) => {
                    const detail = open?.id === id ? open : null;
                    const date = new Date(sentAt);
                    const contentId = panelId + "-" + encodeURIComponent(id);
                    const data = detail?.status === "ready" ? detail.data : null;
                    const review = data?.review;
                    const greeting = data?.greeting;
                    const stars = Math.min(5, Math.max(0, Math.round(review?.stars ?? 0)));
                    return (
                        <li key={id} className="min-w-0 rounded-xl border border-amber-100 bg-white">
                            <button type="button" aria-controls={contentId} aria-expanded={!!detail}
                                onClick={() => detail ? closeGreeting() : void openGreeting(id)}
                                className="grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-xl border-0 bg-white px-3 py-2.5 text-start text-slate-950 hover:bg-amber-50">
                                <span className="min-w-0">
                                    <span className="block break-words text-base font-bold leading-snug">
                                        {title}
                                        {unread ? <span className="ml-1.5 inline-block size-2 rounded-full bg-amber-700" aria-label={t("unread")} role="img" /> : null}
                                    </span>
                                    {excerpt && !detail ? <span className="mt-0.5 block break-words text-sm leading-snug text-slate-600">{excerpt}</span> : null}
                                </span>
                                <span className="flex shrink-0 items-center gap-1 self-start text-xs font-medium text-slate-600">
                                    <time dateTime={date.toISOString()}>{format.dateTime(date, { dateStyle: "medium" })}</time>
                                    <ChevronDown aria-hidden="true" className={detail ? "rotate-180" : ""} size={16} />
                                </span>
                            </button>

                            <div id={contentId} hidden={!detail} className="mx-3 border-t border-amber-100 pb-3 pt-2">
                                {detail?.status === "loading" ? <p role="status" className="m-0 text-sm text-slate-700">{t("loading")}</p> : null}
                                {detail?.status === "unavailable" ? <p role="status" className="m-0 text-sm text-slate-700">{t("unavailable")}</p> : null}
                                {detail?.status === "error" ? (
                                    <div className="flex flex-wrap items-center gap-x-3">
                                        <p role="alert" className="m-0 text-sm text-slate-700">{t("error")}</p>
                                        <button type="button" onClick={() => void openGreeting(id)} className="min-h-11 font-semibold text-amber-950 underline">{t("retry")}</button>
                                    </div>
                                ) : null}
                                {review?.comment ? <p className="m-0 whitespace-pre-wrap break-words text-base leading-7 text-slate-900">{review.comment}</p> : null}
                                {stars > 0 ? <p className="m-0 flex items-center gap-1.5 text-sm font-semibold text-amber-950"><Star aria-hidden="true" size={16} /> {t("stars", { count: stars })}</p> : null}
                                {greeting ? (
                                    <FamilyGreetingReplyButtons
                                        key={greeting.revision}
                                        path={assignmentsApi + encodeURIComponent(id) + "/feedback-reply"}
                                        revision={greeting.revision}
                                        reply={greeting.reply}
                                        onRefresh={() => void openGreeting(id)}
                                        onSent={refreshRoom}
                                        thanksOnly
                                    />
                                ) : null}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </details>
    );
}
