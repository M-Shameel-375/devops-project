import Link from "next/link";

import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { FeatureNav } from "./feature-nav";

/** The feature pages: a light header with the four modules, then the page, then a short footer. */
export default function FeaturesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-(--page-cool) text-(--text)">
      <header className="sticky top-0 z-40 border-b border-(--line) bg-(--surface)/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link aria-label="Skill-Verse home" className="shrink-0" href="/"><Brand /></Link>
          <div className="order-3 w-full min-w-0 md:order-none md:w-auto md:flex-1"><FeatureNav /></div>
          <div className="ml-auto flex items-center gap-1.5">
            <Button asChild className="hidden sm:inline-flex" variant="ghost"><Link href="/login">Login</Link></Button>
            <Button asChild><Link href="/signup">Sign up</Link></Button>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-(--line) bg-(--surface)">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-(--text-muted) sm:px-6">
          <Link aria-label="Skill-Verse home" href="/"><Brand /></Link>
          <div className="flex flex-wrap gap-5">
            <Link className="hover:text-(--text)" href="/">Home</Link>
            <Link className="hover:text-(--text)" href="/privacy">Privacy</Link>
            <Link className="hover:text-(--text)" href="/terms">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
