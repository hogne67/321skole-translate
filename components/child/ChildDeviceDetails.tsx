"use client";

import { MonitorSmartphone } from "lucide-react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { FAMILY_DEVICE_RENEWAL_WINDOW_DAYS, familyDeviceDaysLeft, type FamilyRoomData } from "@/lib/familyDevice";

export default function ChildDeviceDetails({ device, previewNow, variant = "full" }: {
    device: FamilyRoomData["device"];
    previewNow?: number;
    variant?: "full" | "notice" | "detail";
}) {
    const t = useTranslations("childSpace.device");
    const format = useFormatter();
    const now = useNow({ updateInterval: previewNow === undefined ? 60_000 : undefined });
    const expiry = Number.isFinite(device.expiresAt) ? new Date(device.expiresAt) : null;
    const daysLeft = expiry ? familyDeviceDaysLeft(device.expiresAt, previewNow ?? now.getTime()) : 0;
    const expiresSoon = daysLeft > 0 && daysLeft <= FAMILY_DEVICE_RENEWAL_WINDOW_DAYS;
    const expiryLabel = expiry ? t.rich("expires", {
        date: format.dateTime(expiry, { dateStyle: "long" }),
        time: (chunks) => <time dateTime={expiry.toISOString()}>{chunks}</time>,
    }) : null;
    if (variant === "notice") {
        return expiresSoon ? (
            <div role="status" className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
                <MonitorSmartphone aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
                <p className="m-0"><strong>{t("renewalHint")}</strong> {expiryLabel}</p>
            </div>
        ) : null;
    }

    return (
        <div className="mt-3 inline-flex max-w-full items-start gap-3 rounded-xl border border-emerald-200 bg-white/80 px-3 py-2 text-emerald-950">
            <MonitorSmartphone aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-emerald-700" />
            <div className="min-w-0 break-words">
                <dl className="m-0">
                    <dt className="text-xs font-semibold text-emerald-800">{t("label")}</dt>
                    <dd className="m-0 text-sm font-bold">{device.name ?? t("number", { number: device.number })}</dd>
                </dl>
                {expiryLabel ? (
                    <p className="mb-0 mt-1 text-xs leading-5 text-slate-700">
                        {expiryLabel}
                    </p>
                ) : null}
                {expiresSoon && variant === "full" ? (
                    <p role="status" className="mb-0 mt-2 rounded-lg bg-amber-100 px-2 py-1 text-xs font-semibold leading-5 text-amber-950">
                        {t("renewalHint")}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
