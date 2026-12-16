"use client";

import { ArrowRight, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/app-ui/drawer";
import { Avatar, Badge, StatusBadge } from "@/components/app-ui/primitives";
import type { User } from "@/modules/admin/components/types";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
      <dt className="text-(--text-muted)">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

/** Quick facts about a user, opened from the list without leaving it. */
export function UserQuickView({ user, onClose }: { user: User | null; onClose: () => void }) {
  return (
    <Drawer label={user ? `${user.name}, quick view` : "User quick view"} onClose={onClose} open={Boolean(user)}>
      {user && (
        <>
          <header className="border-b border-(--line) bg-linear-to-b from-(--primary-soft) to-transparent p-5 pr-14 dark:bg-none">
            <Avatar initials={user.initials} size="lg" url={user.avatarUrl} />
            <h2 className="mt-3 font-heading text-xl font-semibold tracking-[-0.01em] wrap-anywhere">{user.name}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-(--text-muted)">
              <Mail className="shrink-0" size={14} />
              <span className="wrap-anywhere">{user.email}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <StatusBadge status={user.status} />
              {user.role === "Admin" && <Badge tone="primary">Admin</Badge>}
              {user.verified ? (
                <Badge tone="info">
                  <CheckCircle2 size={12} /> Verified
                </Badge>
              ) : (
                <Badge tone="warning">Unverified</Badge>
              )}
            </div>
          </header>

          <section aria-label="Profile progress" className="border-b border-(--line) p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-(--text-muted)">Profile completed</span>
              <strong className="font-semibold tabular-nums">{user.profileCompletion}%</strong>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
              <span className="block h-full rounded-full bg-(--primary-solid)" style={{ width: `${user.profileCompletion}%` }} />
            </div>
          </section>

          <dl className="divide-y divide-(--line)">
            <Fact label="Role" value={user.role} />
            <Fact label="Trust score" value={String(user.trust)} />
            <Fact label="Joined" value={user.joined} />
            <Fact label="Last sign-in" value={user.activity} />
          </dl>

          <div className="mt-auto border-t border-(--line) p-5">
            <Button asChild className="w-full">
              <Link href={`/admin/users/${user.id}`}>
                View full details <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
        </>
      )}
    </Drawer>
  );
}
