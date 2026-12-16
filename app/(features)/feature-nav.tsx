"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { modules } from "@/shared/platform/modules";

/** The four feature pages as tabs. They scroll sideways on phones. */
export function FeatureNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Features" className="-mx-1 flex gap-1 overflow-x-auto px-1">
      {modules.map(({ id, label, icon: Icon }) => {
        const active = pathname === `/features/${id}`;
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors duration-150", active ? "bg-(--primary-soft) text-(--on-primary-soft)" : "text-(--text-muted) hover:bg-(--surface-2) hover:text-(--text)")}
            href={`/features/${id}`}
            key={id}
          >
            <Icon size={15} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
