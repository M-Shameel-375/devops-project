import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AppUserProvider } from "@/shared/auth/app-user-context";
import { getAppUser } from "@/shared/auth/user-auth";
import { CallExperience } from "@/shared/video-call/call-experience";

export const metadata: Metadata = {
  title: "Call | Skill-Verse",
  robots: { index: false, follow: false },
};

/**
 * The full-screen call room, outside the app shell so the video gets the whole screen.
 * ?resume=1 comes from the "Return to call" bar and skips the lobby.
 */
export default async function CallPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ resume?: string }> }) {
  const [{ id }, { resume }] = await Promise.all([params, searchParams]);
  const user = await getAppUser();
  if (!user) redirect(`/login?next=/call/${encodeURIComponent(id)}`);

  return (
    <AppUserProvider user={user}>
      <CallExperience callId={decodeURIComponent(id)} resume={resume === "1"} />
    </AppUserProvider>
  );
}
