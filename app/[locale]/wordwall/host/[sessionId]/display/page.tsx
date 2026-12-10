"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Cloud, Clock3, Download, List, Moon, Move, QrCode, Radio, Sun, Users, X } from "lucide-react";
import { useTranslations } from "next-intl";
import WordCloud from "@/components/live/WordCloud";
import "@/components/live/wordCloudDisplay.css";
import { auth } from "@/lib/firebase";

type WordwallWord = { word: string; count: number };
type WordwallParticipant = { id: string; displayName: string };
type WordwallSession = {
  id: string;
  code: string;
  status: "lobby" | "active" | "finished";
  prompt: string;
  motion: "calm" | "alive" | "energy";
  timerSeconds: number | null;
  endsAt: number | null;
  words: WordwallWord[];
  total: number;
  participantCount: number;
  participants: WordwallParticipant[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function safeString(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function wordwallCopy(locale: string) {
  if (locale === "en") {
    return {
      defaultPrompt: "Write one word that fits.",
      participantFallback: "Participant",
      fallbackTitle: "Word cloud",
      fetchFailed: "Could not load the word cloud.",
      loginStart: "You must be signed in to start.",
      startFailed: "Could not start the word cloud.",
      pdfFailed: "Could not create PDF.",
      code: "Code",
      brand: "321school word cloud",
      participantsReady: (count: number) => `${count} ${count === 1 ? "participant" : "participants"} ready`,
      wordsSubmitted: (count: number) => `${count} ${count === 1 ? "word" : "words"} submitted`,
      timeUp: "Time is up",
      timeLeft: "Time left",
      closeTitle: "Close big screen",
      join: "Join",
      goTo: "Go to",
      makingQr: "Making QR...",
      starting: "Starting...",
      startWordwall: "Start word cloud",
      moveModeOn: "Move mode on",
      moveWords: "Move words",
      makingPdf: "Creating PDF...",
      printPdf: "Print PDF",
      waitingParticipants: "Waiting for participants...",
      lobbyHint: "Students scan the QR or enter the code. Start when the class is ready.",
      ready: "ready",
      waitingWords: "Waiting for words...",
      studentHint: "Students use the code or QR.",
      pdfTitle: "Word cloud",
      generatedAt: "Created",
      prompt: "Task",
      responses: "Responses",
      space: "Room",
      featured: "Focus words",
      pinned: "Pinned words",
      allWords: "All words",
      noWords: "No words yet",
    };
  }
  if (locale === "pt") {
    return {
      defaultPrompt: "Escreva uma palavra que combine.",
      participantFallback: "Participante",
      fallbackTitle: "Nuvem de palavras",
      fetchFailed: "Não foi possível carregar a nuvem de palavras.",
      loginStart: "Você precisa estar conectado para iniciar.",
      startFailed: "Não foi possível iniciar a nuvem de palavras.",
      pdfFailed: "Não foi possível criar o PDF.",
      code: "Código",
      brand: "321school nuvem de palavras",
      participantsReady: (count: number) => `${count} ${count === 1 ? "participante pronto" : "participantes prontos"}`,
      wordsSubmitted: (count: number) => `${count} ${count === 1 ? "palavra enviada" : "palavras enviadas"}`,
      timeUp: "O tempo acabou",
      timeLeft: "Tempo restante",
      closeTitle: "Fechar tela grande",
      join: "Entrar",
      goTo: "Ir para",
      makingQr: "Criando QR...",
      starting: "Iniciando...",
      startWordwall: "Iniciar nuvem",
      moveModeOn: "Modo mover ativo",
      moveWords: "Mover palavras",
      makingPdf: "Criando PDF...",
      printPdf: "Imprimir PDF",
      waitingParticipants: "Aguardando participantes...",
      lobbyHint: "Os alunos escaneiam o QR ou digitam o código. Inicie quando a turma estiver pronta.",
      ready: "prontos",
      waitingWords: "Aguardando palavras...",
      studentHint: "Os alunos usam o código ou QR.",
      pdfTitle: "Nuvem de palavras",
      generatedAt: "Criado",
      prompt: "Tarefa",
      responses: "Respostas",
      space: "Sala",
      featured: "Palavras em foco",
      pinned: "Palavras marcadas",
      allWords: "Todas as palavras",
      noWords: "Ainda não há palavras",
    };
  }
  return {
    defaultPrompt: "Skriv ett ord som passer.",
    participantFallback: "Deltaker",
    fallbackTitle: "Ordsky",
    fetchFailed: "Kunne ikke hente ordskyen.",
    loginStart: "Du må være innlogget for å starte.",
    startFailed: "Kunne ikke starte ordskyen.",
    pdfFailed: "Kunne ikke lage PDF.",
    code: "Kode",
    brand: "321school ordsky",
    participantsReady: (count: number) => `${count} deltakere klare`,
    wordsSubmitted: (count: number) => `${count} ord sendt inn`,
    timeUp: "Tiden er ute",
    timeLeft: "Tid igjen",
    closeTitle: "Lukk storskjerm",
    join: "Bli med",
    goTo: "Gå til",
    makingQr: "Lager QR...",
    starting: "Starter...",
    startWordwall: "Start ordsky",
    moveModeOn: "Flyttemodus på",
    moveWords: "Flytt ord",
    makingPdf: "Lager PDF...",
    printPdf: "Skriv ut PDF",
    waitingParticipants: "Venter på deltakere...",
    lobbyHint: "Elevene skanner QR eller skriver kode. Start når klassen er klar.",
    ready: "klare",
    waitingWords: "Venter på ord...",
    studentHint: "Elevene bruker kode eller QR.",
    pdfTitle: "Ordsky",
    generatedAt: "Laget",
    prompt: "Oppgave",
    responses: "Svar",
    space: "Rom",
    featured: "Fokusord",
    pinned: "Markerte ord",
    allWords: "Alle ord",
    noWords: "Ingen ord ennå",
  };
}

function normalizeSession(value: unknown, defaultPrompt: string, participantFallback: string): WordwallSession | null {
  if (!isRecord(value) || !isRecord(value.session)) return null;
  const session = value.session;
  return {
    id: safeString(session.id),
    code: safeString(session.code),
    status: session.status === "finished" ? "finished" : session.status === "active" ? "active" : "lobby",
    prompt: safeString(session.prompt, defaultPrompt),
    motion: session.motion === "calm" || session.motion === "energy" ? session.motion : "alive",
    timerSeconds: typeof session.timerSeconds === "number" && session.timerSeconds > 0 ? session.timerSeconds : null,
    endsAt: typeof session.endsAt === "number" && session.endsAt > 0 ? session.endsAt : null,
    words: Array.isArray(session.words)
      ? session.words.filter(isRecord).map((word) => ({
        word: safeString(word.word),
        count: typeof word.count === "number" ? word.count : 1,
      })).filter((word) => word.word)
      : [],
    total: typeof session.total === "number" ? session.total : 0,
    participantCount: typeof session.participantCount === "number" ? session.participantCount : 0,
    participants: Array.isArray(session.participants)
      ? session.participants.filter(isRecord).map((participant) => ({
        id: safeString(participant.id),
        displayName: safeString(participant.displayName, participantFallback),
      })).filter((participant) => participant.id)
      : [],
  };
}

function formatRemaining(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes <= 0) return `${rest}s`;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export default function WordwallDisplayPage() {
  const params = useParams<{ locale: string; sessionId: string }>();
  const router = useRouter();
  const locale = params.locale;
  const copy = useMemo(() => wordwallCopy(locale), [locale]);
  const t = useTranslations("teacherBoardIndex.wordCloud");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [qrExpanded, setQrExpanded] = useState<boolean | null>(null);
  const [view, setView] = useState<"cloud" | "list">("cloud");
  const sessionId = params.sessionId;
  const [session, setSession] = useState<WordwallSession | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [error, setError] = useState("");
  const [startBusy, setStartBusy] = useState(false);
  const [printBusy, setPrintBusy] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [wordPositions, setWordPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [now, setNow] = useState(() => Date.now());

  const joinUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/${locale}/wordwall/${sessionId}`;
  }, [locale, sessionId]);
  const liveUrlText = useMemo(() => {
    if (typeof window === "undefined") return "/live";
    return `${window.location.host}/live`;
  }, []);

  const load = useCallback(async () => {
    const res = await fetch(`/api/wordwall-sessions/${encodeURIComponent(sessionId)}`, { cache: "no-store" });
    const data = (await res.json().catch(() => ({}))) as unknown;
    if (!res.ok) {
      setError(isRecord(data) && typeof data.error === "string" ? data.error : copy.fetchFailed);
      return;
    }
    setSession(normalizeSession(data, copy.defaultPrompt, copy.participantFallback));
    setError("");
  }, [copy.defaultPrompt, copy.fetchFailed, copy.participantFallback, sessionId]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 1200);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!joinUrl) return;
    import("qrcode")
      .then((mod) => mod.default.toDataURL(joinUrl, { margin: 1, scale: 8 }))
      .then(setQrUrl)
      .catch(() => setQrUrl(""));
  }, [joinUrl]);

  function closeDisplay() {
    if (window.opener) {
      window.close();
      return;
    }
    router.push(`/${locale}/teacher/board`);
  }

  async function startWordwall() {
    if (startBusy || !session || session.status !== "lobby") return;
    const current = auth.currentUser;
    if (!current) {
      setError(copy.loginStart);
      return;
    }
    setStartBusy(true);
    setError("");
    try {
      const token = await current.getIdToken();
      const res = await fetch(`/api/wordwall-sessions/${encodeURIComponent(sessionId)}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "start" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: unknown };
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : copy.startFailed);
      await load();
    } catch (event) {
      setError(event instanceof Error ? event.message : copy.startFailed);
    } finally {
      setStartBusy(false);
    }
  }

  async function downloadPdf() {
    if (!session || printBusy) return;
    setPrintBusy(true);
    setError("");
    try {
      const generatedAt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale === "pt" ? "pt-BR" : "nb-NO", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date());
      const res = await fetch("/api/pdf/board-wordwall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            title: copy.pdfTitle,
            subtitle: session.prompt,
            prompt: session.prompt,
            generatedAt,
            responseCount: session.total,
            words: session.words,
            labels: {
              generatedAt: copy.generatedAt,
              prompt: copy.prompt,
              responses: copy.responses,
              space: copy.space,
              featured: copy.featured,
              pinned: copy.pinned,
              allWords: copy.allWords,
              noWords: copy.noWords,
              site: "321school.com",
            },
          },
        }),
      });
      if (!res.ok) throw new Error(copy.pdfFailed);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ordsky.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (event) {
      setError(event instanceof Error ? event.message : copy.pdfFailed);
    } finally {
      setPrintBusy(false);
    }
  }

  const words = session?.words ?? [];
  const participants = session?.participants.slice(0, 48) ?? [];
  const isLobby = session?.status === "lobby";
  const hasTimer = session?.status === "active" && typeof session.endsAt === "number" && typeof session.timerSeconds === "number";
  const remaining = hasTimer ? Math.max(0, Math.ceil(((session?.endsAt ?? 0) - now) / 1000)) : null;
  const timerDone = hasTimer && remaining === 0;
  const timerPct = hasTimer && session?.timerSeconds ? Math.max(0, Math.min(100, (((session.timerSeconds - (remaining ?? 0)) / session.timerSeconds) * 100))) : 0;

  const showQr = qrExpanded ?? isLobby;

  return (
    <main className="wordwall-display" data-theme={theme}>
      <div className="ww-shell">
        <header className="ww-header">
          <div className="ww-heading">
            <div className="ww-brand"><Radio size={15} aria-hidden="true" />{copy.brand}</div>
            <h1>{session?.prompt ?? copy.fallbackTitle}</h1>
            <div className="ww-stats">
              <span className="ww-phase" data-active={session?.status === "active" && !timerDone}>{!session ? t("loading") : (session.status === "finished" || timerDone) ? t("finished") : isLobby ? t("waiting") : t("active")}</span>
              <p>{isLobby ? copy.participantsReady(session?.participantCount ?? 0) : copy.wordsSubmitted(session?.total ?? 0)}</p>
            </div>
          </div>
          <div className="ww-header-actions">
            <button type="button" className="ww-code" onClick={() => setQrExpanded(!showQr)} aria-label={t(showQr ? "hideQr" : "showQr") + ". " + copy.code + " " + (session?.code ?? "------")} aria-expanded={showQr} aria-controls="wordwall-qr">
              <span><small>{copy.code}</small><strong>{session?.code || "------"}</strong></span><QrCode aria-hidden="true" />
            </button>
            <button type="button" onClick={closeDisplay} className="ww-close" aria-label={copy.closeTitle}><X size={20} aria-hidden="true" /></button>
          </div>
        </header>
        {error ? <div role="alert" className="ww-error">{error}</div> : null}
        <div className="ww-toolbar">
          <div className="ww-tools">
            {words.length > 0 && !isLobby ? <div className="ww-view" role="group" aria-label={t("cloudLabel")}>
              <button type="button" aria-pressed={view === "cloud"} onClick={() => setView("cloud")}><Cloud aria-hidden="true" />{t("cloud")}</button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><List aria-hidden="true" />{t("list")}</button>
            </div> : null}
            <button type="button" onClick={() => setTheme(value => value === "light" ? "dark" : "light")}>
              {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}{t(theme === "light" ? "dark" : "light")}
            </button>
            {words.length > 0 ? <>
              {view === "cloud" ? <button type="button" aria-pressed={moveMode} onClick={() => setMoveMode(value => !value)}><Move aria-hidden="true" />{moveMode ? copy.moveModeOn : copy.moveWords}</button> : null}
              <button type="button" onClick={() => void downloadPdf()} disabled={printBusy}><Download aria-hidden="true" />{printBusy ? copy.makingPdf : copy.printPdf}</button>
            </> : null}
          </div>
          {hasTimer ? <div className="ww-timer" data-done={timerDone}><Clock3 size={17} aria-hidden="true" /><span>{timerDone ? copy.timeUp : copy.timeLeft}</span><strong>{formatRemaining(remaining ?? 0)}</strong></div> : null}
        </div>
        <section className="ww-stage" data-qr={showQr}>
          <div className="ww-cloud-panel">
            {hasTimer ? <div className="ww-progress" data-done={timerDone}><div style={{ width: timerPct + "%" }} /></div> : null}
            {!session ? <div className="ww-empty"><Cloud aria-hidden="true" /><h2>{t("loading")}</h2></div>
              : isLobby ? <div className="ww-empty"><Users aria-hidden="true" /><h2>{copy.waitingParticipants}</h2><p>{copy.lobbyHint}</p><span className="ww-ready">{session.participantCount} {copy.ready}</span>
                {participants.length > 0 ? <div className="ww-participants">{participants.map(participant => <span key={participant.id}>{participant.displayName}</span>)}</div> : null}
              </div> : words.length > 0 ? view === "cloud" ? <WordCloud words={words} motion={session.status === "finished" || timerDone ? "calm" : session.motion} moveMode={moveMode} positions={wordPositions} onMove={(word, position) => setWordPositions(previous => ({ ...previous, [word]: position }))} />
                : <ul className="ww-word-list" aria-label={t("list")}>{words.map(item => <li key={item.word}><span>{item.word}</span><strong aria-label={t("wordCount", { word: item.word, count: item.count })}>{item.count}</strong></li>)}</ul>
              : <div className="ww-empty"><Cloud aria-hidden="true" /><h2>{copy.waitingWords}</h2><p>{copy.studentHint}</p></div>}
          </div>
          {showQr ? <aside id="wordwall-qr" className="ww-qr-panel">
            <h2>{copy.join}</h2>
            <div className="ww-qr-image">{qrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrUrl} alt={t("qrAlt")} />
            ) : <span>{copy.makingQr}</span>}</div>
            <a href={"/" + locale + "/live"}>{copy.goTo} {liveUrlText}</a>
            {isLobby ? <button type="button" onClick={() => void startWordwall()} disabled={startBusy} className="ww-start">{startBusy ? copy.starting : copy.startWordwall}</button> : null}
          </aside> : null}
        </section>
      </div>
    </main>
  );
}
