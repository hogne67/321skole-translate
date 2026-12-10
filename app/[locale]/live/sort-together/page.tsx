import { redirect } from "next/navigation";

/** Keep the approved design URL useful, but serve the real teacher flow. */
export default async function SortTogetherPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect("/" + locale + "/teacher/board/sort");
}
