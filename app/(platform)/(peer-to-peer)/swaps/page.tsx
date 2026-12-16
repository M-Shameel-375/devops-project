import { SwapsView } from "@/modules/peer-to-peer/components/swaps/swaps-view";

export const metadata = { title: "Swap requests" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;

  return <SwapsView initialTab={tab} />;
}
