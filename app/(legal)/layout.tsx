import Link from "next/link";

import { Brand } from "@/components/shared/brand";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-(--bg) text-(--text)">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-5">
        <Link aria-label="Skill-Verse home" href="/">
          <Brand />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl animate-in px-4 pt-4 pb-16 duration-300 fade-in slide-in-from-bottom-1 [&_h1]:mb-1.5 [&_h1]:font-heading [&_h1]:text-[clamp(1.75rem,5vw,2.4rem)] [&_h1]:font-semibold [&_h1]:tracking-[-0.025em] [&_h2]:mt-7 [&_h2]:mb-2 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-semibold [&_li]:text-base [&_li]:leading-relaxed [&_li]:text-(--text-muted) [&_p]:mb-2.5 [&_p]:text-base [&_p]:leading-relaxed [&_p]:text-(--text-muted) [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </main>
    </div>
  );
}
