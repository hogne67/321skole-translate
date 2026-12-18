import OutdoorEntry from "@/components/explore/OutdoorEntry";

export default async function ExplorePage({ searchParams }: {
  searchParams: Promise<{ view?: string | string[]; tour?: string | string[]; action?: string | string[] }>;
}) {
  const { view, tour, action } = await searchParams;
  return <OutdoorEntry builder={view === "builder"} tour={typeof tour === "string" ? tour : undefined}
    action={typeof action === "string" ? action : undefined} />;
}
