"use client";

import { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Printer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

const buttonClass = "inline-flex min-h-10 items-center justify-center rounded-lg border border-solid border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

export default function SpaceJoinLinks({ code, showCode = false, printHref }: {
  code: string; showCode?: boolean; printHref?: string;
}) {
  const t = useTranslations("spaces");
  const detail = useTranslations("spaceDetail.administration");
  const actions = useTranslations("spaceDetail.actions");
  const locale = useLocale();
  const qrId = useId();
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [qr, setQr] = useState<{ code: string; dataUrl: string } | null>(null);
  const [qrBusy, setQrBusy] = useState(false);
  const qrImage = qr?.code === code ? qr.dataUrl : null;

  function joinUrl() {
    return `${window.location.origin}/${locale}/join?code=${encodeURIComponent(code)}`;
  }

  async function copy(copyCode: boolean) {
    try {
      await navigator.clipboard.writeText(copyCode ? code : joinUrl());
      setNotice({ text: detail(copyCode ? "codeCopied" : "linkCopied") });
    } catch {
      setNotice({ text: detail("copyFailed"), error: true });
    }
  }

  async function toggleQr() {
    setNotice(null);
    if (qrImage) {
      setQr(null);
      return;
    }
    setQrBusy(true);
    try {
      const QRCode = (await import("qrcode")).default;
      setQr({ code, dataUrl: await QRCode.toDataURL(joinUrl(), { margin: 2, scale: 6 }) });
    } catch {
      setNotice({ text: detail("qrFailed"), error: true });
    } finally {
      setQrBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {showCode && <>
          <div className="mr-2">
            <div className="text-xs font-semibold text-slate-700">{detail("roomCode")}</div>
            <div className="break-all font-mono text-xl font-bold text-slate-950">{code || detail("codeMissing")}</div>
          </div>
          <button type="button" disabled={!code} onClick={() => void copy(true)} className={buttonClass}>{t("list.copyCodeTitle")}</button>
        </>}
        <button type="button" disabled={!code} onClick={() => void copy(false)} className={buttonClass}>
          {printHref ? detail("inviteWithLink") : t("list.copyJoinLink")}
        </button>
        <button type="button" disabled={!code || qrBusy} onClick={() => void toggleQr()} aria-expanded={Boolean(qrImage)} aria-controls={qrId} className={buttonClass}>
          {qrImage ? detail("hideRoomQr") : printHref ? detail("inviteWithQr") : t("list.joinWithQr")}
        </button>
        {printHref && code && (
          <Link href={printHref} className={buttonClass + " gap-2 no-underline"}>
            <Printer aria-hidden="true" className="h-4 w-4" />
            {actions("printRoom")}
          </Link>
        )}
      </div>
      {qrBusy && <p role="status" className="mb-0 mt-2 text-sm text-slate-600">{t("qr.generating")}</p>}
      <div id={qrId} hidden={!qrImage}>
        {qrImage && <Image src={qrImage} alt={t("qr.imageAlt")} width={256} height={256} unoptimized className={"mt-3 h-auto max-w-full rounded-xl border border-solid border-slate-200" + (printHref ? " w-48 sm:w-64" : "")} />}
      </div>
      <p role={notice?.error ? "alert" : "status"} className={notice ? `mb-0 mt-2 text-sm ${notice.error ? "text-red-700" : "text-emerald-800"}` : "sr-only"}>
        {notice?.text}
      </p>
    </div>
  );
}
