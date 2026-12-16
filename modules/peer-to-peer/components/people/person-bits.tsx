"use client";

import { ShieldCheck, Star } from "lucide-react";

import { Avatar, Badge } from "@/components/app-ui/primitives";
import type { PairStatus, PersonSummary } from "@/modules/peer-to-peer/lib/swaps";
import { cn } from "@/lib/utils";

export function PersonAvatar({ person, size = "md" }: { person: PersonSummary; size?: "sm" | "md" | "lg" }) {
  return (
    <span className="relative inline-flex w-fit shrink-0">
      <Avatar initials={person.initials} size={size} url={person.avatarUrl} />
      {person.online && (
        <span aria-label="Online" className={cn("absolute -right-0.5 -bottom-0.5 rounded-full border-2 border-(--surface) bg-(--success)", size === "lg" ? "size-4" : "size-3")} title="Online now" />
      )}
    </span>
  );
}

export function TrustLine({ person }: { person: PersonSummary }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-(--text-muted)">
      <span className="inline-flex items-center gap-1" title="Trust Score"><ShieldCheck size={12} /> {person.trust}</span>
      {person.sessions > 0 && (
        <span className="inline-flex items-center gap-1"><Star size={12} /> {person.rating.toFixed(1)} · {person.sessions} {person.sessions === 1 ? "session" : "sessions"}</span>
      )}
      {person.online && <span className="font-medium text-(--success)">Online</span>}
    </span>
  );
}

const PAIR_LABELS: Record<Exclude<PairStatus, "none">, { label: string; tone: "info" | "warning" | "success" }> = {
  sent: { label: "Request sent", tone: "info" },
  received: { label: "Wants to swap with you", tone: "warning" },
  active: { label: "Swapping", tone: "success" },
};

export function PairBadge({ status }: { status: PairStatus }) {
  if (status === "none") return null;
  const { label, tone } = PAIR_LABELS[status];
  return <Badge tone={tone}>{label}</Badge>;
}
