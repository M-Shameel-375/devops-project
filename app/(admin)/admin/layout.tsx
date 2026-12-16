import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getAdminProfile } from "@/modules/admin/server/admin-auth";
import { AdminLogin } from "@/modules/admin/components/admin-login";
import { AdminProvider } from "@/modules/admin/components/shell/admin-context";
import { AdminShell } from "@/modules/admin/components/shell/admin-shell";

export const metadata: Metadata = {
  title: { default: "Admin | Skill-Verse", template: "%s | Skill-Verse Admin" },
  description: "Skill-Verse administration.",
  robots: { index: false, follow: false },
};

/** Guards every admin page. Without administrator access, the sign-in form shows instead. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const profile = await getAdminProfile();

  if (!profile) return <AdminLogin />;

  return (
    <AdminProvider profile={profile}>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
