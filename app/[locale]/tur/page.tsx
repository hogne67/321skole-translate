import type { Metadata } from "next";
import SharedTourViewer from "@/components/explore/SharedTourViewer";
import { outdoorCopy } from "@/components/explore/outdoorCopy";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: outdoorCopy(locale).title + " · 321school",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default function SharedTourPage() {
  return <SharedTourViewer />;
}
