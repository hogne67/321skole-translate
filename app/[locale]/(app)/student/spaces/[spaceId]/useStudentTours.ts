import { useEffect, useState } from "react";
import type { ExploreActivityChoice, ExploreRoom } from "@/lib/explore/room";
import { roomRequest } from "@/lib/explore/roomRequest.client";

type RoomIdentity = { uid: string; spaceId: string; participantId: string };
type Result = { identity: RoomIdentity; activities: ExploreActivityChoice[]; failed: boolean };
const empty: ExploreActivityChoice[] = [];

// Explore activities are server-protected and do not use the lesson listener.
export function useStudentTours(identity: RoomIdentity | null) {
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!identity) return;
    const controller = new AbortController();
    const { signal } = controller;
    const url = `/api/explore/spaces/${encodeURIComponent(identity.spaceId)}`;
    let pending = false;
    async function refresh() {
      if (!identity || pending) return;
      pending = true;
      try {
        const room = await roomRequest<ExploreRoom>(url, signal);
        if (!signal.aborted) {
          setResult({ identity, activities: room.role === "student" ? room.activities : empty, failed: false });
        }
      } catch (error) {
        if (signal.aborted) return;
        const denied = error instanceof Error && ["forbidden", "unauthenticated", "not_found"].includes(error.message);
        setResult({ identity, activities: empty, failed: !denied });
      } finally {
        pending = false;
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [identity, attempt]);

  // Changing account or room must hide old titles before the next effect runs.
  const current = result?.identity === identity ? result : null;
  return {
    activities: current?.activities ?? empty,
    loading: Boolean(identity && !current),
    failed: current?.failed,
    retry: () => { setResult(null); setAttempt(value => value + 1); },
  };
}

const labels = {
  nb: {
    walk: "Uteaktivitet", build: "Lag din egen tur", start: "Start tur", open: "Åpne oppdrag",
    failed: "Kunne ikke hente turoppdragene.", retry: "Prøv igjen",
  },
  en: {
    walk: "Outdoor activity", build: "Create your own tour", start: "Start tour", open: "Open activity",
    failed: "Could not load tour activities.", retry: "Try again",
  },
  pt: {
    walk: "Atividade ao ar livre", build: "Crie o seu passeio", start: "Iniciar passeio", open: "Abrir atividade",
    failed: "Não foi possível carregar os passeios.", retry: "Tentar novamente",
  },
};

export function tourListCopy(locale: string) {
  return locale === "nb" ? labels.nb : locale === "pt" ? labels.pt : labels.en;
}
