"use client";

import { ArrowLeft, Award, Gift, Medal, Printer, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@/i18n/navigation";
import styles from "./ChildRoomWins.module.css";

export type RoomWin = {
    id: string;
    kind: "personal" | "shared" | "assigned";
    title: string;
    reward?: string;
    rewardGiven?: boolean;
};

function DiplomaPaper({ win, roomTitle, headingId }: { win: RoomWin; roomTitle: string; headingId?: string }) {
    const t = useTranslations("childSpace.wins");
    return (
        <article className={`${styles.paper} flex flex-col items-center justify-center rounded-2xl border-2 border-violet-300 bg-violet-50 px-4 py-9 text-center sm:px-8`}>
            <Award aria-hidden="true" className="mx-auto text-violet-800" size={52} strokeWidth={1.4} />
            <h2 id={headingId} className="mb-0 mt-3 text-3xl font-black tracking-tight text-violet-950">{t("diploma")}</h2>
            <p className="mb-0 mt-3 max-w-full break-words text-lg font-bold">{roomTitle}</p>
            <p className="mb-0 mt-4 text-sm font-semibold text-violet-900">{t(`kinds.${win.kind}`)}</p>
            <p className="mb-0 mt-1 max-w-full break-words text-xl font-black">{win.title}</p>
        </article>
    );
}

function Diploma({ win, roomTitle, onClose }: { win: RoomWin; roomTitle: string; onClose: () => void }) {
    const t = useTranslations("childSpace.wins");
    const ref = useRef<HTMLDialogElement>(null);
    const heading = useId();
    useEffect(() => {
        ref.current?.showModal();
    }, []);

    return createPortal(
        <>
            <dialog
                ref={ref}
                onClose={onClose}
                aria-labelledby={heading}
                className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-violet-200 bg-white p-3 text-slate-950 shadow-xl backdrop:bg-slate-950/55 sm:p-5"
            >
                <div className="mb-2 flex justify-end">
                    <button type="button" onClick={() => ref.current?.close()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50">
                        <X aria-hidden="true" size={17} /> {t("close")}
                    </button>
                </div>
                <DiplomaPaper win={win} roomTitle={roomTitle} headingId={heading} />
                <div className="mt-3 flex justify-end">
                    <button type="button" onClick={() => window.print()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-violet-800 px-4 py-2 font-bold text-white hover:bg-violet-900">
                        <Printer aria-hidden="true" size={18} /> {t("print")}
                    </button>
                </div>
            </dialog>
            <style media="print">{"@page { size: A4; margin: 18mm; }"}</style>
            <div aria-hidden="true" className={styles.printSheet}>
                <DiplomaPaper win={win} roomTitle={roomTitle} />
            </div>
        </>,
        document.body,
    );
}

export default function ChildRoomWins({ wins, roomTitle, goalsHref, loading, incomplete }: {
    wins: RoomWin[];
    roomTitle: string;
    goalsHref: string;
    loading: boolean;
    incomplete: boolean;
}) {
    const t = useTranslations("childSpace.wins");
    const [certificate, setCertificate] = useState<RoomWin | null>(null);
    return (
        <section aria-labelledby="child-wins" className="grid gap-4 rounded-3xl border border-violet-200 bg-violet-50 p-4 sm:p-6">
            <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-violet-900"><Medal aria-hidden="true" size={26} /></span>
                <h2 id="child-wins" className="m-0 text-2xl font-black text-violet-950">{t("title")}</h2>
            </div>
            {loading ? <p className="m-0 text-sm text-slate-700" role="status">{t("loading")}</p> : null}
            {incomplete ? <p className="m-0 text-sm text-slate-700" role="status">{t("incomplete")}</p> : null}
            {wins.length > 0 ? (
                <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
                    {wins.map((win) => (
                        <li key={win.id} className="flex min-w-0 flex-col items-start gap-3 rounded-2xl border border-violet-200 bg-white p-4">
                            <Award aria-hidden="true" className="text-violet-800" size={32} />
                            <div className="min-w-0">
                                <p className="m-0 text-sm font-bold text-violet-900">{t(`kinds.${win.kind}`)}</p>
                                <h3 className="m-0 mt-0.5 break-words text-xl font-black text-slate-950">{win.title}</h3>
                            </div>
                            {win.reward ? (
                                <div className="flex w-full min-w-0 items-start gap-2 rounded-xl bg-emerald-50 p-3 text-emerald-950">
                                    <Gift aria-hidden="true" className="mt-0.5 shrink-0" size={19} />
                                    <div className="min-w-0">
                                        <p className="m-0 text-sm font-bold">{t(win.rewardGiven ? "given" : "reward")}</p>
                                        <p className="m-0 break-words">{win.reward}</p>
                                    </div>
                                </div>
                            ) : null}
                            <button type="button" aria-label={t("diplomaFor", { title: win.title })} onClick={() => setCertificate(win)} className="mt-auto inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-300 bg-white px-3 py-2 text-sm font-extrabold text-violet-950 hover:bg-violet-50">
                                {t("showDiploma")}
                            </button>
                        </li>
                    ))}
                </ul>
            ) : !loading && !incomplete ? <p className="m-0 text-slate-700">{t("empty")}</p> : null}
            <Link href={goalsHref} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl px-2 font-bold text-violet-950">
                <ArrowLeft aria-hidden="true" size={17} /> {t("backToGoals")}
            </Link>
            {certificate ? <Diploma win={certificate} roomTitle={roomTitle} onClose={() => setCertificate(null)} /> : null}
        </section>
    );
}
