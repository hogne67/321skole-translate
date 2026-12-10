"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useLocale, useTranslations } from "next-intl";
import AuthGate from "@/components/AuthGate";
import { auth } from "@/lib/firebase";
import { commonPupilSignInHref } from "@/lib/printPupilCodeCard";

type PrintedPupil = { id: string; name: string; studentCode: string } & (
  | { kind: "room" }
  | { kind: "school"; commonCodeReady?: boolean }
  | { kind: "private"; teacherId: string; commonCodeReady?: boolean }
);

type PrintData = {
  room: { title: string; roomCode: string; schoolId: string | null };
  students: PrintedPupil[];
  schoolCodes: "available" | "disabled" | "restricted";
  unavailableSchoolCodes: number;
};

type StudentAccessRow = PrintedPupil & { entryUrl: string | null; qrDataUrl: string | null };

type PrintState =
  | { status: "loading" | "forbidden" | "notFound" | "failed" }
  | { status: "ready"; data: PrintData; rows: StudentAccessRow[] };

type Copy = {
  loading: string;
  notFound: string;
  forbidden: string;
  failed: string;
  back: string;
  print: string;
  checking: string;
  pageTitle: string;
  intro: string;
  roomName: string;
  roomCode: string;
  studentName: string;
  studentCode: string;
  manualTitle: string;
  manualTip: string;
  legacyCodeTip: string;
  noStudents: string;
  disabled: string;
  restricted: string;
  legacyCodes: (count: number) => string;
  qrAlt: string;
};

const norwegianCopy: Copy = {
  loading: "Laster elevtilganger …",
  notFound: "Fant ikke rommet eller romkoden.",
  forbidden: "Du har ikke tilgang til å hente elevkoder for dette rommet.",
  failed: "Kunne ikke hente elevkodene akkurat nå. Prøv å oppdatere siden.",
  back: "Tilbake til medlemmer",
  print: "Skriv ut / lagre PDF",
  checking: "Sjekker elevkodene …",
  pageTitle: "Elevtilganger",
  intro: "Del ut ett kort til hver elev. Eleven kan bruke samme kort på mobil, PC eller i en ny nettleser.",
  roomName: "Rom",
  roomCode: "Romkode",
  studentName: "Elev",
  studentCode: "Din elevkode",
  manualTitle: "Hvis QR-koden ikke brukes",
  manualTip: "Gå til 321school.com, velg «Logg inn med elevkode» og skriv inn romkoden og elevkoden.",
  legacyCodeTip: "Gå til 321school.com og velg «Logg inn med elevkode», deretter «Bruk romkode og elevkode». Skriv inn begge kodene.",
  noStudents: "Ingen elever med utskrivbar elevkode i dette rommet.",
  disabled: "Skolen har slått av personlige elevkoder. Inviter eleven med e-postadresse.",
  restricted: "Bare romeieren kan skrive ut de personlige elevkodene i dette skolerommet.",
  legacyCodes: (count) => count === 1
    ? "Én eldre elevkode kan ikke vises. Velg «Gi ny elevkode» på elevkortet for å få en kode som kan skrives ut."
    : count + " eldre elevkoder kan ikke vises. Velg «Gi ny elevkode» på de aktuelle elevkortene for å få koder som kan skrives ut.",
  qrAlt: "QR-kode for elevtilgang",
};

const copy: Record<string, Copy> = {
  no: norwegianCopy,
  nb: norwegianCopy,
  en: {
    loading: "Loading student access …",
    notFound: "Room or room code not found.",
    forbidden: "You cannot retrieve student codes for this room.",
    failed: "Could not retrieve student codes right now. Try refreshing the page.",
    back: "Back to members",
    print: "Print / save PDF",
    checking: "Checking student codes …",
    pageTitle: "Student access",
    intro: "Give each student one card. Students can use the same card on a phone, computer or in a new browser.",
    roomName: "Room",
    roomCode: "Room code",
    studentName: "Student",
    studentCode: "Your student code",
    manualTitle: "If you do not use the QR code",
    manualTip: "Go to 321school.com, choose “Sign in with a student code” and enter the room code and student code.",
    legacyCodeTip: "Go to 321school.com and choose “Sign in with a student code,” then “Use a room code and student code.” Enter both codes.",
    noStudents: "No students with printable codes in this room.",
    disabled: "The school has turned off personal student codes. Invite the student by email address.",
    restricted: "Only the room owner can print personal student codes in this school room.",
    legacyCodes: (count) => count === 1
      ? "One older student code cannot be shown. Choose “Issue new student code” on the student card to get a printable code."
      : count + " older student codes cannot be shown. Choose “Issue new student code” on the relevant student cards to get printable codes.",
    qrAlt: "QR code for student access",
  },
  pt: {
    loading: "Carregando o acesso dos alunos …",
    notFound: "Sala ou código da sala não encontrado.",
    forbidden: "Você não tem acesso aos códigos dos alunos desta sala.",
    failed: "Não foi possível carregar os códigos agora. Tente atualizar a página.",
    back: "Voltar aos membros",
    print: "Imprimir / salvar PDF",
    checking: "Verificando os códigos dos alunos …",
    pageTitle: "Acesso dos alunos",
    intro: "Entregue um cartão a cada aluno. O mesmo cartão funciona no celular, no computador ou em outro navegador.",
    roomName: "Sala",
    roomCode: "Código da sala",
    studentName: "Aluno",
    studentCode: "Seu código de aluno",
    manualTitle: "Se você não usar o código QR",
    manualTip: "Acesse 321school.com, escolha “Entrar com código de aluno” e digite o código da sala e o código do aluno.",
    legacyCodeTip: "Acesse 321school.com e escolha “Entrar com código de aluno”, depois “Usar código da sala e código de aluno”. Digite os dois códigos.",
    noStudents: "Nenhum aluno com código disponível para impressão nesta sala.",
    disabled: "A escola desativou os códigos pessoais de aluno. Convide o aluno pelo endereço de e-mail.",
    restricted: "Apenas o dono da sala pode imprimir os códigos pessoais de aluno nesta sala escolar.",
    legacyCodes: (count) => count === 1
      ? "Um código de aluno antigo não pode ser exibido. Selecione “Gerar novo código do aluno” no cartão para obter um código imprimível."
      : count + " códigos de aluno antigos não podem ser exibidos. Selecione “Gerar novo código do aluno” nos cartões correspondentes para obter códigos imprimíveis.",
    qrAlt: "Código QR para acesso do aluno",
  },
};

function safeFilenamePart(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function loadPrintData(user: User, spaceId: string, locale: string, signal: AbortSignal): Promise<PrintState> {
  const token = await user.getIdToken();
  signal.throwIfAborted();
  if (auth.currentUser !== user) return { status: "forbidden" };

  const response = await fetch("/api/teacher/spaces/" + encodeURIComponent(spaceId) + "/members/print-codes", {
    cache: "no-store",
    headers: { Authorization: "Bearer " + token },
    signal,
  });
  if (response.status === 401 || response.status === 403) return { status: "forbidden" };
  if (response.status === 404 || response.status === 409) return { status: "notFound" };
  if (!response.ok) return { status: "failed" };

  const data: PrintData = await response.json();
  signal.throwIfAborted();
  const students = [...data.students].sort((a, b) => a.name.localeCompare(b.name, locale === "no" ? "nb" : locale));
  const rows: StudentAccessRow[] = students.map(student => {
    let href: string | null = null;
    if (student.kind !== "room" && student.commonCodeReady) {
      href = commonPupilSignInHref(locale);
    } else if (student.kind === "private") {
      href = "/" + locale + "/join?" + new URLSearchParams({ teacher: student.teacherId });
    } else if (student.kind === "school" && data.room.schoolId) {
      href = "/" + locale + "/join?" + new URLSearchParams({ school: data.room.schoolId });
    } else if (student.kind === "room") {
      href = "/" + locale + "/join?" + new URLSearchParams({ code: data.room.roomCode, studentCode: student.studentCode });
    }
    return { ...student, entryUrl: href ? new URL(href, window.location.origin).href : null, qrDataUrl: null };
  });
  if (rows.length === 0) return { status: "ready", data, rows };

  try {
    const QRCode = (await import("qrcode")).default;
    const qrByUrl = new Map<string, Promise<string>>();
    await Promise.allSettled(rows.map(async (student) => {
      const url = student.entryUrl;
      if (!url) return;
      let qr = qrByUrl.get(url);
      if (!qr) {
        qr = QRCode.toDataURL(url, { margin: 1, scale: 8, color: { dark: "#0f172a", light: "#ffffff" } });
        qrByUrl.set(url, qr);
      }
      student.qrDataUrl = await qr;
    }));
  } catch {
    // The cards still carry the manual sign-in details.
  }

  return { status: "ready", data, rows };
}

function StudentAccessPrintInner({ user, spaceId, locale }: { user: User; spaceId: string; locale: string }) {
  const text = copy[locale] ?? norwegianCopy;
  const codeCopy = useTranslations("teacherMembers.studentCode");
  const privateCopy = useTranslations("teacherMembers.privatePupilCode");
  const backHref = "/" + locale + "/teacher/spaces/" + encodeURIComponent(spaceId) + "/members";
  const [state, setState] = useState<PrintState>({ status: "loading" });
  const [checking, setChecking] = useState(false);
  const activeSession = useRef<AbortController | null>(null);
  const printSheet = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    activeSession.current = controller;
    const isCurrent = () => !controller.signal.aborted && auth.currentUser === user;
    loadPrintData(user, spaceId, locale, controller.signal)
      .then((result) => { if (isCurrent()) setState(result); })
      .catch(() => { if (isCurrent()) setState({ status: "failed" }); });
    return () => {
      controller.abort();
      activeSession.current = null;
    };
  }, [locale, spaceId, user]);

  const title = state.status === "ready" ? state.data.room.title : "";
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = "321school-elevtilganger-" + (safeFilenamePart(title) || spaceId) + ".pdf";
    return () => { document.title = previous; };
  }, [spaceId, title]);

  const print = async () => {
    const controller = activeSession.current;
    if (!controller || checking || auth.currentUser !== user) return;
    const isCurrent = () => !controller.signal.aborted && auth.currentUser === user;
    setChecking(true);

    try {
      const result = await loadPrintData(user, spaceId, locale, controller.signal);
      if (!isCurrent()) return;
      flushSync(() => setState(result));
      if (result.status !== "ready" || result.rows.length === 0) return;

      const sheet = printSheet.current;
      if (!sheet) return;
      const images = Array.from(sheet.querySelectorAll("img"));
      await Promise.allSettled(images.map((image) => image.decode()));
      if (isCurrent() && sheet.isConnected) {
        flushSync(() => setChecking(false));
        window.print();
      }
    } catch {
      if (isCurrent()) setState({ status: "failed" });
    } finally {
      if (isCurrent()) setChecking(false);
    }
  };

  if (state.status !== "ready") {
    return (
      <main className="p-6 text-sm text-slate-700 print:hidden">
        <p role={state.status === "loading" ? "status" : "alert"}>{text[state.status]}</p>
        <Link href={backHref} className="underline underline-offset-4">{text.back}</Link>
      </main>
    );
  }

  const { data, rows } = state;
  const { room, schoolCodes, unavailableSchoolCodes } = data;
  const codeRestriction = schoolCodes === "available" ? null : text[schoolCodes];

  return (
    <main className="student-access-print-root min-h-screen bg-slate-100 p-4 text-slate-950 print:min-h-0 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="text-sm font-medium underline underline-offset-4">{text.back}</Link>
        <button
          type="button"
          onClick={print}
          disabled={checking || rows.length === 0}
          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {checking ? text.checking : text.print}
        </button>
      </div>

      <section
        ref={printSheet}
        className={"mx-auto max-w-5xl bg-white p-6 shadow-sm print:max-w-none print:p-0 print:shadow-none"
          + (checking || rows.length === 0 ? " no-print" : "")}
      >
        <header className="mb-5 border-b border-slate-200 pb-4 print:mb-3 print:pb-3 print:border-solid">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">321school</div>
          <h1 className="m-0 mt-1 text-3xl font-black text-slate-950">{text.pageTitle}</h1>
          {rows.length > 0 ? <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{text.intro}</p> : null}
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            <span>{text.roomName}: <b>{room.title}</b></span>
            {rows.some(row => row.kind === "room") ? <span>{text.roomCode}: <b className="font-mono">{room.roomCode}</b></span> : null}
          </div>
        </header>

        {codeRestriction || unavailableSchoolCodes > 0 || rows.length === 0 ? (
          <div className="no-print mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            {codeRestriction ? <p>{codeRestriction}</p> : null}
            {unavailableSchoolCodes > 0 ? <p>{text.legacyCodes(unavailableSchoolCodes)}</p> : null}
            {!codeRestriction && unavailableSchoolCodes === 0 && rows.length === 0 ? <p>{text.noStudents}</p> : null}
          </div>
        ) : null}

        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          {rows.map((row) => (
            <article key={row.id} className="student-slip break-inside-avoid border border-solid border-slate-300 p-4">
              <div className="flex flex-wrap items-start gap-3 print:flex-nowrap">
                <div className="min-w-0 flex-1 basis-40 print:basis-0">
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">{text.studentName}</div>
                  <div className="mt-1 break-words text-xl font-black text-slate-950">{row.name || text.studentName}</div>
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                    <div className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-800">{text.studentCode}</div>
                    <div className="mt-1 break-all font-mono text-xl font-black text-emerald-900">{row.studentCode}</div>
                  </div>
                </div>

                {row.qrDataUrl ? (
                  <Image
                    src={row.qrDataUrl}
                    alt={text.qrAlt}
                    width={96}
                    height={96}
                    loading="eager"
                    className="h-24 w-24 shrink-0 border border-slate-200"
                    unoptimized
                  />
                ) : null}
              </div>

              {row.kind === "room" ? (
                <div className="mt-3 space-y-2 text-xs leading-5 text-slate-600">
                  <div><span className="font-semibold text-slate-900">{text.roomName}:</span> {room.title}</div>
                  <div><span className="font-semibold text-slate-900">{text.roomCode}:</span> <b className="font-mono">{room.roomCode}</b></div>
                </div>
              ) : null}

              <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-xs leading-5 text-slate-600">
                {row.kind !== "room" && row.qrDataUrl ? (
                  <p className="font-semibold text-slate-900">{codeCopy("scanToSignIn")}</p>
                ) : null}
                <div>
                  {row.qrDataUrl ? <div className="font-bold text-slate-900">{text.manualTitle}</div> : null}
                  {row.kind === "room" ? (
                    <div>{process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true" ? text.legacyCodeTip : text.manualTip}</div>
                  ) : row.commonCodeReady ? (
                    <div>{codeCopy("printCommonInstructions")}</div>
                  ) : (
                    <>
                      <div>{codeCopy("printScopedInstructions")}</div>
                      {row.entryUrl ? <a href={row.entryUrl} className="break-all underline">{row.entryUrl}</a> : null}
                    </>
                  )}
                </div>
                {row.kind === "private" ? <p>{privateCopy("printApproval")}</p> : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      <style jsx global>{`
        .student-access-print-root,
        .student-access-print-root * {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          html:has(.student-access-print-root),
          body:has(.student-access-print-root),
          body *:has(.student-access-print-root) {
            min-height: 0 !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #fff !important;
          }

          :is(body, body *):has(.student-access-print-root)
            > :not(.student-access-print-root, :has(.student-access-print-root)) {
            display: none !important;
          }

          .no-print {
            display: none !important;
          }

          .student-slip {
            min-height: 70mm;
            page-break-inside: avoid;
          }
        }
      `}</style>
    </main>
  );
}

function StudentAccessPrintSession() {
  const locale = useLocale();
  const { spaceId } = useParams<{ spaceId: string }>();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (!user || auth.currentUser !== user) return null;
  if (user.isAnonymous) {
    return <main className="p-6 text-sm text-slate-700 print:hidden" role="alert">{(copy[locale] ?? norwegianCopy).forbidden}</main>;
  }
  return <StudentAccessPrintInner key={JSON.stringify([user.uid, spaceId, locale])} user={user} spaceId={spaceId} locale={locale} />;
}

export default function StudentAccessPrintPage() {
  return (
    <AuthGate>
      <StudentAccessPrintSession />
    </AuthGate>
  );
}
