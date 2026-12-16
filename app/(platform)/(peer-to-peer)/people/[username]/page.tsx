import { ProfileView } from "@/modules/peer-to-peer/components/people/profile-view";

export const metadata = { title: "Member profile" };

/** Profiles open at /people/username. Older links with an id still work. */
export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  return <ProfileView personId={decodeURIComponent(username)} />;
}
