import OutdoorEntry from "@/components/explore/OutdoorEntry";

export default async function ExplorePage({ searchParams }: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  return <OutdoorEntry builder={(await searchParams).view === "builder"} />;
}
