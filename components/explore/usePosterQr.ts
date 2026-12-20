import { useCallback, useEffect, useState } from "react";
import type { TourSummary } from "@/lib/explore/cloudTours";
import type { Guide } from "@/lib/explore/guide";
import { getTourShare, tourShareUrl } from "@/lib/explore/tourSharing.client";
import { tourQrData } from "@/lib/explore/tourQr.client";
import { tourSharingCopy } from "./tourSharingCopy";

export type PosterSharing = {
  uid: string; tour: TourSummary | null; dirty: boolean; open: () => void; initialPosterQr?: boolean;
};

export function posterQrCopy(locale: string) {
  if (locale === "nb") return {
    label: "Ta med QR-koder", caption: "Skann for å åpne posten",
    ready: "Hver kode åpner én post. Den som skanner, kan også se hele turen.",
    save: "Lagre turen og del den før du skriver ut QR-koder.",
    off: "Aktiver deling av turen for å få QR-koder på postarkene.",
    stale: "Oppdater den delte turen før du skriver ut QR-koder.",
  };
  if (locale === "pt") return {
    label: "Incluir códigos QR", caption: "Escaneie para abrir a parada",
    ready: "Cada código abre uma parada. Quem escanear também poderá ver o roteiro inteiro.",
    save: "Salve e compartilhe o roteiro antes de imprimir os códigos QR.",
    off: "Ative o compartilhamento do roteiro para incluir códigos QR nos cartazes.",
    stale: "Atualize o roteiro compartilhado antes de imprimir os códigos QR.",
  };
  return {
    label: "Include QR codes", caption: "Scan to open this stop",
    ready: "Each code opens one stop. Anyone who scans it can also view the full tour.",
    save: "Save and share the tour before printing QR codes.",
    off: "Enable sharing for this tour to include QR codes on station sheets.",
    stale: "Update the shared tour before printing QR codes.",
  };
}

type Preview = { token: string; codes: Map<string, string> };
type State = "loading" | "off" | "stale" | "failed" | Preview | null;

export function usePosterQr(sharing: PosterSharing | undefined, stops: Guide["stops"], locale: string) {
  const labels = posterQrCopy(locale);
  const ui = tourSharingCopy(locale);
  const [state, setState] = useState<State>(sharing?.initialPosterQr ? "loading" : null);
  const uid = sharing?.uid;
  const tour = sharing?.tour;
  const needsSave = !tour || sharing.dirty;
  const preview = !needsSave && state && typeof state === "object" ? state : null;

  // Check again at print time in case another tab stopped or replaced this link.
  const check = useCallback(async (current?: Preview, signal?: AbortSignal) => {
    if (!uid || !tour || needsSave) return false;
    try {
      const share = await getTourShare(uid, tour.id, signal);
      if (signal?.aborted) return false;
      if (!share || share.sourceRevision !== tour.revision) {
        setState(share ? "stale" : "off");
        return false;
      }
      if (current) {
        if (current.token === share.token) return true;
        setState("failed");
        return false;
      }
      const entries = await Promise.all(stops.map(async stop => {
        const url = tourShareUrl(share.token, locale, stop.id);
        return [stop.id, await tourQrData(url, "poster")] as const;
      }));
      if (!signal?.aborted) setState({ token: share.token, codes: new Map(entries) });
    } catch {
      if (!signal?.aborted) setState("failed");
    }
    return false;
  }, [uid, tour, needsSave, stops, locale]);

  useEffect(() => {
    if (state !== "loading" || needsSave) return;
    const controller = new AbortController();
    void check(undefined, controller.signal);
    return () => controller.abort();
  }, [state, needsSave, check]);

  function toggle(enabled: boolean) {
    setState(enabled ? "loading" : null);
  }

  return {
    labels, toggle, enabled: state !== null, codes: preview?.codes,
    canPrint: !state || !!preview,
    verify: () => !state || (!!preview && check(preview)),
    message: needsSave ? labels.save : state === "off" || state === "stale" ? labels[state]
      : state === "failed" ? ui.unavailable : preview ? labels.ready : ui.loading,
    retry: state === "failed",
    manage: needsSave || state === "off" || state === "stale",
  };
}
