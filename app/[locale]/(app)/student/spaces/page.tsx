// app/(app)/student/spaces/page.tsx
"use client";

import { useContext, useEffect, useMemo, useState } from "react";
import { Archive, ChevronRight, DoorOpen, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useTranslations, useLocale } from "next-intl";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc, type Firestore } from "firebase/firestore";
import { listMySpaceIds } from "@/lib/spaceMembership";
import { refreshSchoolStudentRooms } from "@/lib/studentRoomRefresh";
import type { SpaceDoc } from "@/lib/spacesClient";
import { isSpaceRoomArchived, isSpaceRoomClosed } from "@/lib/spaceRoomClosure";
import { privatePupilCodeVisible } from "@/lib/privatePupilCodeConfig";
import { SpacePupilContext } from "@/components/SpacePupilMenu";

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

function requireDb(x: Firestore | null | undefined): Firestore {
  if (!x) throw new Error("Firestore is not initialized (db is null).");
  return x;
}

function safeString(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function getKey(obj: unknown, key: string): unknown {
  if (!isRecord(obj)) return undefined;
  return obj[key];
}

function codeOfSpace(s: SpaceDoc | null | undefined): string | null {
  const code = safeString(getKey(s, "code"));
  if (code) return code;

  const joinCode = safeString(getKey(s, "joinCode"));
  if (joinCode) return joinCode;

  const join = getKey(s, "join");
  if (!isRecord(join)) return null;

  const nested = safeString(join["code"]);
  return nested ?? null;
}

function errMessage(e: unknown, fallback: string) {
  if (e && typeof e === "object" && "message" in e) {
    const m = (e as { message?: unknown }).message;
    if (typeof m === "string" && m.trim()) return m;
  }
  return fallback;
}

export default function StudentSpacesPage() {
  const t = useTranslations("studentSpaces");
  const locale = useLocale();
  const pupil = useContext(SpacePupilContext);

  const [user, setUser] = useState<User | null>(null);
  const [spaces, setSpaces] = useState<Array<{ id: string; data: SpaceDoc }>>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const collatorLocale = useMemo(() => (locale === "no" ? "nb" : "en"), [locale]);

  function titleOfSpace(s: SpaceDoc): string {
    const title = safeString(getKey(s, "title"));
    return title ?? t("defaultTitle");
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    let alive = true;
    const roomRefresh = new AbortController();

    async function run() {
      setErr(null);

      if (!user) {
        if (alive) {
          setSpaces([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);

      try {
        const dbx = requireDb(db);
        if (user.isAnonymous) await refreshSchoolStudentRooms(user, roomRefresh.signal).catch(() => {});
        if (!alive) return;
        const ids = await listMySpaceIds(dbx, user.uid, user.isAnonymous);

        if (!ids.length) {
          if (alive) setSpaces([]);
          return;
        }

        const docs = await Promise.all(
          ids.map(async (id) => {
            const snap = await getDoc(doc(dbx, "spaces", id));
            if (!snap.exists()) return null;
            return { id, data: snap.data() as SpaceDoc };
          })
        );

        const items = docs.filter((x): x is { id: string; data: SpaceDoc } => x !== null);
        items.sort((a, b) => titleOfSpace(a.data).localeCompare(titleOfSpace(b.data), collatorLocale));

        if (alive) setSpaces(items);
      } catch (e: unknown) {
        if (alive) setErr(errMessage(e, t("errors.loadFailed")));
      } finally {
        if (alive) setLoading(false);
      }
    }

    void run();
    return () => {
      alive = false;
      roomRefresh.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, collatorLocale]);

  if (loading) {
    return <p role="status" className="mx-auto max-w-5xl py-4 text-sm text-slate-600">{t("loading")}</p>;
  }

  const activeSpaces = spaces.filter(({ data }) => !isSpaceRoomArchived(data));
  const previousSpaces = spaces.filter(({ data }) => isSpaceRoomArchived(data));
  const usesPrivatePupilCode = privatePupilCodeVisible && process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true"
    && pupil?.status === "active" && user?.isAnonymous && pupil.uid === user.uid
    && spaces.some(({ id, data }) => id === pupil.spaceId && !data.schoolId)
    && !spaces.some(({ data }) => Boolean(data.schoolId));

  return (
    <div className="mx-auto box-border w-full min-w-0 max-w-5xl space-y-5 sm:space-y-6">
      <header className="flex min-w-0 flex-col gap-4 rounded-2xl border border-solid border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-800 text-white">
            <DoorOpen aria-hidden="true" className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <h1 className="m-0 break-words text-2xl font-semibold text-slate-950">{t("title")}</h1>
            <p className="mb-0 mt-1 max-w-lg break-words text-sm leading-relaxed text-slate-700">
              {t(usesPrivatePupilCode ? "privatePupilJoinHint" : privatePupilCodeVisible ? "joinHintWithPrivateCode" : "joinHint")}
            </p>
          </div>
        </div>
        <Link
          href={usesPrivatePupilCode ? "/join?method=code&from=spaces" : "/join"}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-center text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-emerald-900 ${focusRing}`}
        >
          <Plus aria-hidden="true" className="h-4 w-4 shrink-0" />
          {t(usesPrivatePupilCode ? "actions.joinWithPupilCode" : "actions.joinSpace")}
        </Link>
      </header>

      {err ? (
        <p role="alert" className="m-0 rounded-xl border border-solid border-red-200 bg-red-50 p-4 text-sm text-red-800">{err}</p>
      ) : (
        <>
          <section aria-labelledby="student-space-list" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 id="student-space-list" className="m-0 text-lg font-semibold text-slate-950">{t("currentRooms")}</h2>
              {activeSpaces.length > 0 ? (
                <span className="text-sm tabular-nums text-slate-600">{t("meta.roomCount", { count: activeSpaces.length })}</span>
              ) : null}
            </div>
            {activeSpaces.length === 0 ? (
              <p className="m-0 rounded-2xl border border-solid border-slate-200 bg-white p-4 text-sm text-slate-600 sm:p-5">
                {t(previousSpaces.length > 0 ? "noActiveRooms" : "empty")}
              </p>
            ) : (
              <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
                {activeSpaces.map(({ id, data }) => {
                  const title = titleOfSpace(data);
                  const code = codeOfSpace(data);
                  const closed = isSpaceRoomClosed(data);
                  const detailsId = code || closed ? `student-space-${encodeURIComponent(id)}-details` : undefined;

                  return (
                    <li key={id} className="min-w-0">
                      <Link
                        href={`/student/spaces/${encodeURIComponent(id)}`}
                        aria-label={t("actions.openNamedRoom", { title })}
                        aria-describedby={detailsId}
                        className={`group flex h-full min-h-24 min-w-0 items-center gap-3 rounded-2xl border border-solid border-slate-200 bg-white p-4 text-slate-950 no-underline shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50/60 sm:gap-4 ${focusRing}`}
                      >
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-800">
                          <DoorOpen aria-hidden="true" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="m-0 break-words text-base font-semibold leading-snug">{title}</h3>
                          {code || closed ? (
                            <div id={detailsId} className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                              {code ? (
                                <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                                  {t("meta.code")}
                                  <span className="break-all rounded-md bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-800">{code}</span>
                                </span>
                              ) : null}
                              {closed ? <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-900">{t("meta.closed")}</span> : null}
                            </div>
                          ) : null}
                        </div>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-50 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-900">
                          <ChevronRight aria-hidden="true" className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {previousSpaces.length > 0 ? (
            <section aria-labelledby="student-space-history" className="space-y-3 rounded-2xl border border-solid border-slate-200 bg-slate-50 p-4 sm:p-5">
              <h2 id="student-space-history" className="m-0 flex items-center gap-2 text-base font-semibold text-slate-900">
                <Archive aria-hidden="true" className="h-4 w-4 text-slate-500" />
                {t("previousRooms")}
              </h2>
              <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
                {previousSpaces.map(({ id, data }) => (
                  <li key={id} className="min-w-0">
                    <Link
                      href={`/student/spaces/${encodeURIComponent(id)}`}
                      className={`flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-xl border border-solid border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 no-underline hover:border-slate-300 hover:bg-slate-100 ${focusRing}`}
                    >
                      <span className="min-w-0 break-words">{titleOfSpace(data)}</span>
                      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
