import { Suspense } from "react";
import { AuthLayoutClient } from "@/shared/auth/components/auth-layout";

function AuthFallback() {
  return (
    <div className="grid min-h-svh bg-(--bg) lg:grid-cols-2">
      <div className="hidden border-r border-(--line) bg-(--panel-bg) lg:block" />
      <div className="flex items-center justify-center px-4">
        <div aria-hidden="true" className="grid w-full max-w-md animate-pulse gap-4">
          <span className="h-9 w-2/3 rounded-lg bg-(--surface-3)" />
          <span className="h-11 rounded-lg bg-(--surface-3)" />
          <span className="h-11 rounded-lg bg-(--surface-3)" />
          <span className="h-11 rounded-lg bg-(--surface-3)" />
        </div>
      </div>
    </div>
  );
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AuthFallback />}>
      <AuthLayoutClient>{children}</AuthLayoutClient>
    </Suspense>
  );
}
