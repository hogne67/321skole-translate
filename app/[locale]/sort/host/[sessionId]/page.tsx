import { SortLiveSession } from "@/components/live/sort-together/SortLive";
export default async function SortHostPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <SortLiveSession id={sessionId} host />;
}
