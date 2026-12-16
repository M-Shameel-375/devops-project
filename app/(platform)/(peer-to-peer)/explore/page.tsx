import { ExploreView } from "@/modules/peer-to-peer/components/explore/explore-view";

export const metadata = { title: "Explore" };

export default async function Page({ searchParams }: { searchParams: Promise<{ person?: string }> }) {
  const { person } = await searchParams;

  return <ExploreView initialPersonId={person} />;
}
