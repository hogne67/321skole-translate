"use client";

import { useEffect, useId, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { FAMILY_QR_IMAGE_SIZE } from "@/lib/familyDevice";

export default function FamilyQrCode({ image, alt, thumbnailSize }: {
    image: string;
    alt: string;
    thumbnailSize: number;
}) {
    const t = useTranslations("childSpace.shortcut");
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        // Navigating back can hide the access tab while its contents stay mounted.
        const close = () => dialog.current?.close();
        window.addEventListener("popstate", close);
        return () => window.removeEventListener("popstate", close);
    }, []);

    return (
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-center">
            <Image unoptimized src={image} alt={alt} width={thumbnailSize} height={thumbnailSize} className="h-auto rounded-xl bg-white" />
            <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => dialog.current?.showModal()}
                className="inline-flex min-h-11 items-center rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-50"
            >
                {t("enlargeQr")}
            </button>
            <dialog
                ref={dialog}
                aria-labelledby={titleId}
                className="m-auto max-h-[90dvh] w-[min(92vw,30rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl backdrop:bg-black/55 sm:p-5"
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id={titleId} className="m-0 text-base font-bold text-emerald-950">{alt}</h2>
                    <button
                        type="button"
                        autoFocus
                        onClick={() => dialog.current?.close()}
                        className="min-h-11 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold hover:bg-slate-50"
                    >
                        {t("closeQr")}
                    </button>
                </div>
                <Image
                    unoptimized
                    src={image}
                    alt={alt}
                    width={FAMILY_QR_IMAGE_SIZE}
                    height={FAMILY_QR_IMAGE_SIZE}
                    className="mx-auto mt-2 block h-auto w-full max-w-[min(26rem,68dvh)] bg-white [image-rendering:pixelated]"
                />
            </dialog>
        </div>
    );
}
