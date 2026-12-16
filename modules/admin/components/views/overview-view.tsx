"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { OVERVIEW_COLUMNS, overviewMetrics } from "@/modules/admin/lib/export-columns";
import { Activity, ArrowLeftRight, ArrowRight, BookOpenCheck, CalendarClock, Flag, Inbox, ScrollText, UserPlus, Users, UserX } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { AUDIT_ACTIONS, type AuditAction } from "@/modules/admin/lib/permissions";
import { Card, CardHeader, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, StatCard } from "@/components/app-ui/primitives";
import type { Overview } from "@/modules/admin/components/types";

function SignupsChart({ days }: { days: Overview["signups"] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const peak = Math.max(1, ...days.map((day) => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const shown = hovered === null ? null : days[hovered];

  return (
    <div className="p-5">
      <p className="h-5 text-sm text-(--text-muted)" aria-live="polite">
        {shown ? (
          <>
            <strong className="font-semibold text-(--text)">{shown.count}</strong> on {shown.label}
          </>
        ) : (
          <>
            <strong className="font-semibold text-(--text)">{total}</strong> in the last {days.length} days
          </>
        )}
      </p>

      <div className="mt-4 flex h-40 items-stretch border-b border-(--line)" onMouseLeave={() => setHovered(null)}>
        {days.map((day, index) => (
          <button
            aria-label={`${day.label}: ${day.count} sign-ups`}
            className="group flex h-full min-w-0 flex-1 items-end px-px focus-visible:outline-2 focus-visible:outline-(--primary-solid)"
            key={day.date}
            onFocus={() => setHovered(index)}
            onMouseEnter={() => setHovered(index)}
            type="button"
          >
            <span
              className="block w-full rounded-t-sm bg-(--primary-solid) transition-[height,opacity] duration-300 ease-smooth"
              style={{
                height: day.count === 0 ? 2 : `${Math.max(6, (day.count / peak) * 100)}%`,
                opacity: day.count === 0 ? 0.25 : hovered === null || hovered === index ? 1 : 0.45,
              }}
            />
          </button>
        ))}
      </div>

      <div className="mt-2 flex justify-between text-xs text-(--text-subtle)">
        <span>{days[0]?.label}</span>
        <span>{days[days.length - 1]?.label}</span>
      </div>
    </div>
  );
}

function RecentActivity({ rows }: { rows: Overview["recent"] }) {
  if (rows.length === 0) {
    return <EmptyState icon={ScrollText} text="Actions taken by administrators will appear here." title="Nothing yet" />;
  }

  return (
    <ul className="divide-y divide-(--line)">
      {rows.map((row) => (
        <li className="px-5 py-3" key={row.id}>
          <p className="text-sm font-semibold">{AUDIT_ACTIONS[row.action as AuditAction]?.label ?? row.action}</p>
          <p className="mt-0.5 truncate text-[13px] text-(--text-muted)">
            {row.actor} → {row.target}
          </p>
          <p className="mt-0.5 text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}

const QUICK_LINKS = [
  { href: "/admin/users", label: "Review users", text: "Search, filter and open any account." },
  { href: "/admin/users/requests", label: "Handle requests", text: "See what users have asked for." },
  { href: "/admin/logs", label: "Read the audit log", text: "Every admin action, with reasons." },
];

export function OverviewView() {
  const load = useCallback(() => adminFetch<Overview>("/api/admin/overview"), []);
  const { data, error, loading } = useAdminData(load, "/api/admin/overview");
  const totals = data?.totals;

  return (
    <>
      <PageHeader actions={<ExportMenu columns={OVERVIEW_COLUMNS} dataset="overview" label="Export summary" rows={data ? overviewMetrics(data) : null} title="Platform summary" />} description="Everything happening across Skill-Verse right now." title="Overview" />

      {error && <ErrorNote message={error} />}

      {loading && !data && (
        <Card>
          <RowsSkeleton label="Loading overview" rows={6} />
        </Card>
      )}

      {totals && data && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
            <StatCard icon={Users} href="/admin/users" label="Total users" note={`${totals.newThisWeek} new this week · ${totals.users - totals.verified} unverified`} value={totals.users} />
            <StatCard icon={Activity} href="/admin/users/activity" label="Active this week" note="Signed in during the last 7 days" value={totals.activeThisWeek} />
            <StatCard icon={UserX} href="/admin/users" label="Suspended" note="Can't sign in right now" tone={totals.suspended > 0 ? "danger" : undefined} value={totals.suspended} />
            <StatCard icon={BookOpenCheck} href="/admin/peer/listings" label="Skill listings" note="Live offers and requests" value={totals.offers} />
            <StatCard icon={ArrowLeftRight} href="/admin/peer/swaps" label="Active swaps" note="Accepted, in progress" value={totals.sessions} />
            <StatCard icon={CalendarClock} href="/admin/peer/sessions" label="Sessions coming up" note="Confirmed, not yet held" value={totals.upcomingSessions} />
            <StatCard icon={Flag} href="/admin/safety/reports" label="Open reports" note="Waiting for review" tone={totals.reports > 0 ? "danger" : undefined} value={totals.reports} />
            <StatCard icon={Inbox} href="/admin/users/requests" label="Open help requests" note="Waiting for an answer" tone={totals.requests > 0 ? "danger" : undefined} value={totals.requests} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader description="New accounts per day" title="Sign-ups" />
              <SignupsChart days={data.signups} />
            </Card>
            <Card>
              <CardHeader
                actions={
                  <Link className="text-[13px] font-semibold text-(--primary-text) hover:underline" href="/admin/logs">
                    View all
                  </Link>
                }
                title="Recent admin activity"
              />
              <RecentActivity rows={data.recent} />
            </Card>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {QUICK_LINKS.map((link) => (
              <Link
                className="group flex items-center justify-between gap-3 rounded-xl border border-(--line) bg-(--surface) p-4 transition-colors duration-200 hover:border-(--primary-solid)"
                href={link.href}
                key={link.href}
              >
                <span className="min-w-0">
                  <strong className="block text-sm font-semibold">{link.label}</strong>
                  <span className="mt-0.5 block text-[13px] text-(--text-muted)">{link.text}</span>
                </span>
                <ArrowRight className="shrink-0 text-(--text-subtle) transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-(--primary-text)" size={16} />
              </Link>
            ))}
          </div>

          <p className="flex items-center gap-1.5 text-xs text-(--text-subtle)">
            <UserPlus size={13} /> Counts are read live each time this page opens.
          </p>
        </div>
      )}
    </>
  );
}
