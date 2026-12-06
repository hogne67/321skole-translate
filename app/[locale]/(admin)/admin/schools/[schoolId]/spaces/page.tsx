"use client";

import { getAuth, getIdToken } from "firebase/auth";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";

import AdminCard from "@/components/admin/AdminCard";
import AdminSection from "@/components/admin/AdminSection";

type Member = { uid?: string | null; displayName?: string | null; email?: string | null; role?: string | null; status?: string | null };
type Room = {
  id: string;
  title: string;
  ownerUid: string;
  isOpen: boolean;
  archived: boolean;
  lessonAiFeedbackDisabled: boolean;
  writingAiDisabled: boolean;
};
type SchoolResponse = { ok?: boolean; error?: string; school?: { name?: string | null }; members?: Member[] };
type SpacesResponse = { ok?: boolean; error?: string; rooms?: Room[]; nextCursor?: string | null };
type PolicySelection = { pupilHelpDisabled: boolean; teacherFeedbackDisabled: boolean | null };
type PolicyResponse = {
  ok: true;
  schoolId: string;
  policy: PolicySelection;
  restrictions: {
    pupilHelpDisabled: boolean;
    lessonFeedbackDisabled: boolean;
    writingPupilHelpDisabled: boolean;
    writingFeedbackDisabled: boolean;
  };
  version: number;
  canEdit: boolean;
};

function restrictionLabel(schoolDisabled: boolean, roomDisabled = false) {
  if (schoolDisabled) return "Sperret av skolen";
  return roomDisabled ? "Sperret i rommet" : "Tillatt av KI-valgene";
}

async function request<T>(url: string, token: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal });
  const data = (await response.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!response.ok || data.ok !== true) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

export default function AdminSchoolSpacesPage() {
  const locale = useLocale();
  const params = useParams<{ schoolId: string }>();
  const schoolId = typeof params.schoolId === "string" ? params.schoolId : "";
  const [schoolName, setSchoolName] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [draft, setDraft] = useState<PolicySelection | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      setRooms([]);
      setNextCursor(null);
      setPolicy(null);
      setDraft(null);
      setSaveMessage("");
      try {
        const user = getAuth().currentUser;
        if (!user) throw new Error("Du må være innlogget som plattformadministrator.");
        const token = await getIdToken(user, true);
        const base = `/api/admin/schools/${encodeURIComponent(schoolId)}`;
        const [school, spaces, schoolPolicy] = await Promise.all([
          request<SchoolResponse>(base, token, controller.signal),
          request<SpacesResponse>(`${base}/spaces`, token, controller.signal),
          request<PolicyResponse>(`${base}/ai-policy`, token, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setSchoolName(school.school?.name || schoolId);
        setMembers(school.members || []);
        setRooms(spaces.rooms || []);
        setNextCursor(spaces.nextCursor || null);
        setPolicy(schoolPolicy);
        setDraft(schoolPolicy.policy);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Kunne ikke hente rom.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    if (schoolId) void load();
    else { setLoading(false); setError("Manglende skole-ID."); }
    return () => controller.abort();
  }, [schoolId]);

  const memberByUid = useMemo(() => new Map(members.filter((member) => member.uid).map((member) => [member.uid, member])), [members]);
  const groups = useMemo(() => {
    const grouped = new Map<string, Room[]>();
    for (const room of rooms) {
      const owner = room.ownerUid || "unknown";
      const bucket = grouped.get(owner);
      if (bucket) bucket.push(room);
      else grouped.set(owner, [room]);
    }
    return [...grouped].sort(([left], [right]) => {
      const leftName = memberByUid.get(left)?.displayName || left;
      const rightName = memberByUid.get(right)?.displayName || right;
      return leftName.localeCompare(rightName, locale);
    });
  }, [rooms, memberByUid, locale]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const user = getAuth().currentUser;
      if (!user) throw new Error("Du må være innlogget som plattformadministrator.");
      const token = await getIdToken(user, true);
      const url = `/api/admin/schools/${encodeURIComponent(schoolId)}/spaces?after=${encodeURIComponent(nextCursor)}`;
      const data = await request<SpacesResponse>(url, token);
      setRooms((current) => [...current, ...(data.rooms || [])]);
      setNextCursor(data.nextCursor || null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Kunne ikke hente flere rom.");
    } finally {
      setLoadingMore(false);
    }
  }

  const pupilHelpChanged = draft?.pupilHelpDisabled !== policy?.policy.pupilHelpDisabled;
  const feedbackChanged = typeof draft?.teacherFeedbackDisabled === "boolean"
    && draft.teacherFeedbackDisabled !== policy?.policy.teacherFeedbackDisabled;

  async function savePolicy() {
    if (!draft || !policy?.canEdit || schoolId !== policy.schoolId || saving || !(pupilHelpChanged || feedbackChanged)) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const user = getAuth().currentUser;
      if (!user) throw new Error("Du må være innlogget som plattformadministrator.");
      const token = await getIdToken(user, true);
      const url = `/api/admin/schools/${encodeURIComponent(schoolId)}/ai-policy`;
      const response = await fetch(url, {
        method: "PATCH", cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedVersion: policy.version,
          ...(pupilHelpChanged ? { pupilHelpDisabled: draft.pupilHelpDisabled } : {}),
          ...(feedbackChanged ? { teacherFeedbackDisabled: draft.teacherFeedbackDisabled } : {}),
        }),
      });
      if (response.status === 409) {
        const current = await request<PolicyResponse>(url, token);
        setPolicy(current);
        setDraft(current.policy);
        setSaveMessage("KI-valgene ble endret. Oversikten er oppdatert. Gjør endringen på nytt hvis det fortsatt er aktuelt.");
        return;
      }
      const data = await response.json() as PolicyResponse | { ok?: false; error?: string };
      if (data.ok !== true) throw new Error(data.error || `HTTP ${response.status}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setPolicy(data);
      setDraft(data.policy);
      setSaveMessage("Skolens KI-valg er lagret.");
    } catch (cause) {
      setSaveMessage(cause instanceof Error ? cause.message : "Kunne ikke lagre skolens KI-sperrer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <AdminSection eyebrow="Skoler" title={`Spaces · ${schoolName || schoolId}`}
        description="Rom som er knyttet til denne skolen. Oversikten viser lærer og hvilke KI-sperrer som gjelder."
        actionHref={`/${locale}/admin/schools/${encodeURIComponent(schoolId)}`} actionLabel="Til skolen" />

      <AdminCard className="p-4 text-sm text-slate-700">
        Oversikten viser skolens egne rom. KI-valgene gjelder også nye rom. Eldre romsperrer kan fortsatt begrense tilgangen.
      </AdminCard>

      {policy && draft && policy.schoolId === schoolId ? <AdminCard className="p-4">
        <h2 className="text-lg font-semibold text-slate-900">KI-valg for hele skolen</h2>
        <div className="mt-4 flex max-w-xl flex-col gap-4 text-sm text-slate-800">
          <label className="grid gap-1 font-medium">
            KI-hjelp til elever
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2" value={draft.pupilHelpDisabled ? "disabled" : "allowed"} disabled={!policy.canEdit || saving}
              onChange={(event) => setDraft({ ...draft, pupilHelpDisabled: event.target.value === "disabled" })}>
              <option value="allowed">Tillat</option>
              <option value="disabled">Sperr</option>
            </select>
          </label>
          <label className="grid gap-1 font-medium">
            KI-forslag til lærerens tilbakemelding
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2" value={draft.teacherFeedbackDisabled === null ? "mixed" : draft.teacherFeedbackDisabled ? "disabled" : "allowed"}
              disabled={!policy.canEdit || saving}
              onChange={(event) => setDraft({ ...draft, teacherFeedbackDisabled: event.target.value === "mixed" ? null : event.target.value === "disabled" })}>
              {policy.policy.teacherFeedbackDisabled === null ? <option value="mixed">Ulike valg for leksjoner og skriving</option> : null}
              <option value="allowed">Tillat</option>
              <option value="disabled">Sperr</option>
            </select>
          </label>
        </div>
        <button type="button" onClick={() => void savePolicy()} disabled={!policy.canEdit || saving || !(pupilHelpChanged || feedbackChanged)}
          className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? "Lagrer …" : "Lagre for hele skolen"}
        </button>
        {saveMessage ? <p role="status" className="mt-2 text-sm text-slate-700">{saveMessage}</p> : null}
      </AdminCard> : null}

      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p> : null}
      {loading ? <p role="status" className="text-sm text-slate-600">Henter rom …</p> : null}
      {!loading && !error && rooms.length === 0 ? <p className="text-sm text-slate-600">Ingen skoleknyttede rom funnet.</p> : null}

      {groups.map(([ownerUid, ownedRooms]) => {
        const member = memberByUid.get(ownerUid);
        const label = member?.displayName || member?.email || (member ? "Skolemedlem uten navn" : "Eier ikke funnet i skolens medlemsliste");
        return (
          <AdminCard key={ownerUid} className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">{label}</h3>
            <p className="mt-1 text-xs text-slate-600">
              {member ? `${member.role === "school_teacher" ? "Lærer" : "Skolemedlem"} · ${member.status || "ukjent status"}` : "Kontroller skolekoblingen før endring"}
            </p>
            <ul className="mt-4 divide-y divide-slate-200">
              {ownedRooms.map((room) => (
                <li key={room.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{room.title}</p>
                    <p className="text-sm text-slate-600">{room.archived ? "Arkivert" : room.isOpen ? "Åpent" : "Lukket"}</p>
                    {policy?.schoolId === schoolId ? <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm text-slate-600 sm:grid-cols-[auto_auto]">
                      <dt>KI-hjelp til elever</dt>
                      <dd>{restrictionLabel(policy.restrictions.pupilHelpDisabled)}</dd>
                      <dt>KI-hjelp til elever i skriving</dt>
                      <dd>{restrictionLabel(policy.restrictions.writingPupilHelpDisabled, room.writingAiDisabled)}</dd>
                      <dt>KI-forslag til lærer i leksjoner</dt>
                      <dd>{restrictionLabel(policy.restrictions.lessonFeedbackDisabled, room.lessonAiFeedbackDisabled)}</dd>
                      <dt>KI-forslag til lærer i skriving</dt>
                      <dd>{restrictionLabel(policy.restrictions.writingFeedbackDisabled, room.writingAiDisabled)}</dd>
                    </dl> : null}
                  </div>
                  <Link className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                    href={`/${locale}/teacher/spaces/${encodeURIComponent(room.id)}`}>
                    Åpne rom
                  </Link>
                </li>
              ))}
            </ul>
          </AdminCard>
        );
      })}

      {!loading && rooms.length > 0 ? (
        <div className="flex items-center justify-between gap-4 text-sm text-slate-600">
          <span>Viser {rooms.length} rom{nextCursor ? " så langt" : ""}.</span>
          {nextCursor ? <button type="button" onClick={() => void loadMore()} disabled={loadingMore}
            className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-900 disabled:opacity-50">
            {loadingMore ? "Henter …" : "Vis flere"}
          </button> : null}
        </div>
      ) : null}
    </div>
  );
}
