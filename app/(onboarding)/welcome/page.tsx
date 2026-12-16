import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AppUserProvider } from "@/shared/auth/app-user-context";
import { getAppUser } from "@/shared/auth/user-auth";
import { WelcomeView } from "@/shared/account/welcome-view";

export const metadata: Metadata = {
  title: "Set up your profile | Skill-Verse",
  robots: { index: false, follow: false },
};

/** The first stop after signing up. It can be skipped, and opened again from the account menu. */
export default async function WelcomePage() {
  const user = await getAppUser();
  if (!user) redirect("/login?next=/welcome");

  return (
    <AppUserProvider user={user}>
      <WelcomeView />
    </AppUserProvider>
  );
}
