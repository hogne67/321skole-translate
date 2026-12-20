"use client";

import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { CameraOff, ScanLine, X } from "lucide-react";
import { useLocale } from "next-intl";
import type { ScanError } from "@/lib/explore/stopScan";
import "./stopQrScanner.css";

const labels = {
  nb: {
    title: "Skann en post", close: "Lukk skanneren", retry: "Prøv igjen",
    starting: "Åpner kameraet …", ready: "Hold QR-koden på posten innenfor rammen.",
    invalid: "Dette er ikke en postkode. Skann QR-koden på en post.",
    other: "Koden tilhører en annen tur. Prøv en post fra denne turen.",
    missing: "Denne posten finnes ikke lenger. Skann en annen post.",
    unsupported: "Kameraet er ikke tilgjengelig i denne nettleseren.",
    denied: "Kameratilgang er blokkert. Du kan tillate kamera i nettleserens innstillinger.",
    failed: "Kunne ikke starte kameraet. Sjekk om en annen app bruker det.",
    fallback: "Du kan lukke skanneren og velge postnummer i postlisten.",
    privacy: "Koden leses på enheten. Ingen bilder lagres eller sendes.",
  },
  en: {
    title: "Scan a stop", close: "Close scanner", retry: "Try again",
    starting: "Opening camera…", ready: "Fit the QR code on the stop inside the frame.",
    invalid: "This isn't a stop code. Scan the QR code at a stop.",
    other: "This code is for a different tour. Try a stop on this tour.",
    missing: "This stop is no longer available. Scan another stop.",
    unsupported: "The camera is unavailable in this browser.",
    denied: "Camera access is blocked. Allow it in your browser settings.",
    failed: "Could not start the camera. Check if another app is using it.",
    fallback: "You can close the scanner and choose a stop by number in the list.",
    privacy: "The code is read on this device. No images are saved or sent.",
  },
  pt: {
    title: "Escanear uma parada", close: "Fechar leitor", retry: "Tentar novamente",
    starting: "Abrindo a câmera…", ready: "Enquadre o código QR da parada.",
    invalid: "Este não é um código de parada. Escaneie o código QR de uma parada.",
    other: "Este código pertence a outro roteiro. Tente uma parada deste roteiro.",
    missing: "Esta parada não está mais disponível. Escaneie outra parada.",
    unsupported: "A câmera não está disponível neste navegador.",
    denied: "O acesso à câmera está bloqueado. Permita o acesso nas configurações do navegador.",
    failed: "Não foi possível iniciar a câmera. Verifique se outro aplicativo está usando a câmera.",
    fallback: "Você pode fechar o leitor e escolher o número da parada na lista.",
    privacy: "A leitura é feita neste dispositivo. Nenhuma imagem é salva ou enviada.",
  },
};

type State = "starting" | "ready" | "unsupported" | "denied" | "failed" | ScanError;

export default function StopQrScanner({ onRead, onClose }: {
  onRead: (value: string) => ScanError | null; onClose: () => void;
}) {
  const locale = useLocale();
  const ui = locale === "nb" ? labels.nb : locale === "pt" ? labels.pt : labels.en;
  const dialog = useRef<HTMLDialogElement>(null);
  const camera = useRef<HTMLVideoElement>(null);
  const titleId = useId();
  const [state, setState] = useState<State>("starting");
  const [attempt, setAttempt] = useState(0);
  const failed = state === "unsupported" || state === "denied" || state === "failed";
  const read = useEffectEvent(onRead);
  const dismiss = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const video = camera.current!;
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;

    function stop() {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", hide);
      stream?.getTracks().forEach(track => {
        track.removeEventListener("ended", interrupted);
        track.stop();
      });
      video.srcObject = null;
    }

    function interrupted() {
      if (stopped) return;
      stop();
      setState("failed");
    }

    function hide() {
      stop();
      dismiss();
    }

    function onVisibility() {
      if (document.hidden) hide();
    }

    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setState("unsupported");
        return;
      }
      try {
        const { default: decode } = await import("jsqr");
        if (stopped) return;
        const live = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: "environment" } },
        });
        // The user can dismiss the scanner while the permission prompt is open.
        if (stopped) {
          live.getTracks().forEach(track => track.stop());
          return;
        }
        stream = live;
        live.getVideoTracks().forEach(track => track.addEventListener("ended", interrupted));
        video.srcObject = live;
        await video.play();
        if (stopped) return;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return interrupted();
        setState("ready");

        const scan = () => {
          if (stopped) return;
          const { videoWidth: w, videoHeight: h } = video;
          const side = Math.min(w, h);
          if (video.readyState >= 2 && side > 0) {
            // Match the square, centered preview and cap work on high-resolution phones.
            const size = Math.min(640, side);
            if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
            let result;
            try {
              ctx.drawImage(video, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
              const pixels = ctx.getImageData(0, 0, size, size);
              result = decode(pixels.data, size, size, { inversionAttempts: "dontInvert" });
            } catch {
              return interrupted();
            }
            if (result) {
              const rejection = read(result.data);
              if (!rejection) return stop();
              setState(rejection);
            }
          }
          timer = window.setTimeout(scan, 180);
        };
        scan();
      } catch (error) {
        if (stopped) return;
        stop();
        setState(error instanceof Error && error.name === "NotAllowedError" ? "denied" : "failed");
      }
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", hide);
    if (document.hidden) hide();
    else void start();
    return stop;
  }, [attempt]);

  return <dialog ref={dialog} className="stop-qr-scanner explore-no-print" data-state={state} aria-labelledby={titleId}
    onCancel={event => {
      event.stopPropagation();
      event.preventDefault();
      onClose();
    }}>
    <div className="stop-qr-heading">
      <h2 id={titleId}><ScanLine size={22} aria-hidden />{ui.title}</h2>
      <button type="button" className="stop-qr-close" aria-label={ui.close} onClick={onClose}><X size={21} aria-hidden /></button>
    </div>
    <div className="stop-qr-camera" hidden={failed}>
      <video muted playsInline ref={camera} aria-hidden />
    </div>
    {failed && <CameraOff size={32} aria-hidden />}
    <p className="stop-qr-status" role="status">{ui[state]}</p>
    <p className="stop-qr-hint">{failed ? ui.fallback : ui.privacy}</p>
    {failed && state !== "unsupported" && <button type="button" className="stop-qr-retry" onClick={() => {
      setState("starting");
      setAttempt(value => value + 1);
    }}>{ui.retry}</button>}
  </dialog>;
}
