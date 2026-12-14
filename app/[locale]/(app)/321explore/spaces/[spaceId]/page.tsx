import SpaceExplore from "@/components/explore/SpaceExplore";

type Props = {
  params: Promise<{ spaceId: string }>;
  searchParams: Promise<{ activity?: string | string[]; submission?: string | string[]; edit?: string | string[] }>;
};

export default async function ExploreSpacePage({ params, searchParams }: Props) {
  const [{ spaceId }, query] = await Promise.all([params, searchParams]);
  return <SpaceExplore spaceId={spaceId}
    activityId={typeof query.activity === "string" ? query.activity : undefined}
    subId={typeof query.submission === "string" ? query.submission : undefined}
    editExample={query.edit === "guide"} />;
}
