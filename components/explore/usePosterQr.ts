import { useCallback, useEffect, useMemo, useState } from "react";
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
    off: "Aktiver deling av turen før du skriver ut QR-koder.",
    stale: "Oppdater den delte turen før du skriver ut QR-koder.",
  };
  if (locale === "pt") return {
    label: "Incluir códigos QR", caption: "Escaneie para abrir a parada",
    ready: "Cada código abre uma parada. Quem escanear também poderá ver o roteiro inteiro.",
    save: "Salve e compartilhe o roteiro antes de imprimir os códigos QR.",
    off: "Ative o compartilhamento do roteiro antes de imprimir os códigos QR.",
    stale: "Atualize o roteiro compartilhado antes de imprimir os códigos QR.",
  };
  return {
    label: "Include QR codes", caption: "Scan to open this stop",
    ready: "Each code opens one stop. Anyone who scans it can also view the full tour.",
    save: "Save and share the tour before printing QR codes.",
    off: "Enable sharing for this tour before printing QR codes.",
    stale: "Update the shared tour before printing QR codes.",
  };
}

type Preview = { token: string; codes?: Map<string, string>; coverCode?: string };
type State = "off" | "stale" | "failed" | Preview;
type Options = { cover: boolean; posts: boolean; optional: boolean };

export function usePosterQr(sharing: PosterSharing | undefined, stops: Guide["stops"], locale: string,
  { cover, posts, optional }: Options) {
  const labels = posterQrCopy(locale);
  const ui = tourSharingCopy(locale);
  const uid = sharing?.uid;
  const tour = sharing?.tour;
  const needsSave = !tour || sharing.dirty;
  const enabled = !!uid && (cover || posts);
  const [attempt, setAttempt] = useState(0);
  // A change of destination, owner or revision must hide any previous codes immediately.
  const request = useMemo(() => enabled && uid && tour && !needsSave
    ? { uid, tour, stops, locale, cover, posts, attempt } : null,
    [enabled, uid, tour, needsSave, stops, locale, cover, posts, attempt]);
  const [loaded, setLoaded] = useState<{ request: NonNullable<typeof request>; result: State }>();
  const state = request && (loaded?.request === request ? loaded.result : "loading");
  const preview = state && typeof state === "object" ? state : null;

  // Fetch the active link once for the whole printout. Never create a share here.
  const check = useCallback(async (current?: Preview, signal?: AbortSignal) => {
    if (!request) return false;
    const save = (result: State) => {
      if (!signal?.aborted) setLoaded({ request, result });
    };
    try {
      const share = await getTourShare(request.uid, request.tour.id, signal);
      if (signal?.aborted) return false;
      if (!share || share.sourceRevision !== request.tour.revision) {
        save(share ? "stale" : "off");
        return false;
      }
      if (current) {
        if (current.token === share.token) return true;
        save("failed");
        return false;
      }
      const coverCode = request.cover
        ? await tourQrData(tourShareUrl(share.token, request.locale)) : undefined;
      if (signal?.aborted) return false;
      const codes = request.posts ? new Map(await Promise.all(request.stops.map(async stop => {
        const url = tourShareUrl(share.token, request.locale, stop.id);
        return [stop.id, await tourQrData(url, "poster")] as const;
      }))) : undefined;
      save({ token: share.token, coverCode, codes });
    } catch {
      save("failed");
    }
    return false;
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    void check(undefined, controller.signal);
    return () => controller.abort();
  }, [request, check]);

  // The book can still be printed without a code. QR cards and opted-in posters require a valid link.
  const withoutCode = !enabled || (optional && !preview && state !== "loading");
  return {
    labels, enabled, codes: preview?.codes, coverCode: preview?.coverCode,
    withoutCode, canPrint: withoutCode || !!preview,
    verify: () => withoutCode || (!!preview && check(preview)),
    message: needsSave ? labels.save : state === "off" ? labels.off : state === "stale" ? labels.stale
      : state === "failed" ? ui.unavailable : preview ? labels.ready : ui.loading,
    retry: state === "failed" ? () => setAttempt(count => count + 1) : undefined,
    manage: needsSave || state === "off" || state === "stale",
  };
}
