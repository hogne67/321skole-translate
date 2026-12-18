"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useUserProfile } from "@/lib/useUserProfile";
import { roomRequest } from "@/lib/explore/room.client";
import type { ExploreDestination } from "@/lib/explore/room";
import { openTour } from "@/lib/explore/cloudTours.client";
import type { SavedTour } from "@/lib/explore/cloudTours";
import GuideWorkshop from "./GuideWorkshop";
import { outdoorCopy } from "./outdoorCopy";
import { spaceExploreCopy } from "./spaceCopy";
import { TourArtwork } from "./TourArtwork";
import "./outdoor.css";

function RoomChoices({ locale }: { locale: string }) {
  const [rooms, setRooms] = useState<ExploreDestination[] | null>(null);
  const [failed, setFailed] = useState(false);
  const copy = spaceExploreCopy(locale);
  useEffect(() => {
    const abort = new AbortController();
    roomRequest<{ spaces: ExploreDestination[] }>("/api/explore/spaces", abort.signal)
      .then(({ spaces }) => {
        if (!abort.signal.aborted) setRooms(spaces.sort((a, b) => a.title.localeCompare(b.title, locale)));
      }).catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [locale]);
  return <section className="outdoor-list" aria-labelledby="tour-rooms">
    <h2 id="tour-rooms">{copy.chooseRoom}</h2>
    <p role="status">{failed ? copy.roomsUnavailable : !rooms ? copy.loadingRooms
      : !rooms.length ? copy.noRooms : outdoorCopy(locale).rooms}</p>
    {rooms?.map(room => <Link key={room.id} href={`/${locale}/321explore/spaces/${encodeURIComponent(room.id)}`}>
      <strong>{room.title}</strong><ArrowRight size={18} aria-hidden />
    </Link>)}
  </section>;
}

function AccountTour({ owner, id, action }: { owner: string; id: string; action?: string }) {
  const locale = useLocale();
  const ui = outdoorCopy(locale);
  const [tour, setTour] = useState<SavedTour | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    openTour(owner, id, controller.signal)
      .then(data => { if (!controller.signal.aborted) setTour(data); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [owner, id, attempt]);
  if (tour) return <GuideWorkshop draftOwner={owner} initialTour={tour} action={action} />;
  return <main className="outdoor-page">
    <Link href={`/${locale}/content?filter=tour`} className="outdoor-back"><ArrowLeft size={17} aria-hidden />{ui.myContent}</Link>
    <p role="status">{failed ? ui.loadFailed : ui.loading}</p>
    {failed && <div className="outdoor-options"><button type="button" onClick={() => {
      setFailed(false);
      setAttempt(n => n + 1);
    }}>{ui.retry}</button></div>}
  </main>;
}

export default function OutdoorEntry({ builder, tour, action }: { builder: boolean; tour?: string; action?: string }) {
  const { user, profile, loading } = useUserProfile();
  const locale = useLocale();
  const copy = outdoorCopy(locale);
  const [choose, setChoose] = useState(false);
  if (loading) return null;
  const allowed = user && !user.isAnonymous && profile?.role === "teacher";
  if (allowed && builder && tour) return <AccountTour key={JSON.stringify([user.uid, tour, action])} owner={user.uid} id={tour} action={action} />;
  if (allowed && builder) return <GuideWorkshop key={user.uid} draftOwner={user.uid} />;
  return <main className="outdoor-page">
    <Link href={`/${locale}/tools`} className="outdoor-back"><ArrowLeft size={17} aria-hidden />{copy.backTools}</Link>
    <h1>{copy.title}</h1>
    <p>{allowed ? copy.intro : copy.teacherOnly}</p>
    {allowed && <>
      <div className="outdoor-grid">
        <Link href={`/${locale}/321explore?view=builder`} className="outdoor-activity">
          <TourArtwork />
          <span className="outdoor-name">{copy.builder}<small>Beta</small></span>
          <span>{copy.builderIntro}</span>
          <strong>{copy.make}<ArrowRight size={19} aria-hidden /></strong>
        </Link>
        <button type="button" className="outdoor-activity" aria-expanded={choose} aria-controls="outdoor-rooms"
          onClick={() => setChoose(!choose)}>
          <TourArtwork assignment />
          <span className="outdoor-name">{spaceExploreCopy(locale).heading}<small>Beta</small></span>
          <span>{copy.taskIntro}</span>
          <strong>{copy.assign}<ArrowRight size={19} aria-hidden /></strong>
        </button>
      </div>
      <div id="outdoor-rooms">{choose && <RoomChoices key={user.uid} locale={locale} />}</div>
    </>}
  </main>;
}
