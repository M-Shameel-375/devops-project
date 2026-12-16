import { ListingView } from "@/modules/peer-to-peer/components/explore/listing-view";

export const metadata = { title: "Skill details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <ListingView id={id} />;
}
