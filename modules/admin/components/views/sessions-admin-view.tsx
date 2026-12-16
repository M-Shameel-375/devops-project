"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { SESSION_COLUMNS } from "@/modules/admin/lib/export-columns";
import { CalendarClock, CheckCircle2, Clock3, Radio, Search, XCircle } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs, StatCard } from "@/components/app-ui/primitives";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import type { AdminSession, AdminSessionState } from "@/modules/admin/lib/api-types";
import { hasAccess } from "@/modules/admin/lib/permissions";
import { useNow } from "@/lib/use-now";

const TABS = ["Upcoming", "Requested", "Completed", "Missed", "Cancelled", "All"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATES: Record<Tab, AdminSessionState[] | null> = {
  Upcoming: ["live", "upcoming"],
  Requested: ["requested"],
  Completed: ["completed"],
  Missed: ["missed"],
  Cancelled: ["cancelled"],
  All: null,
};
const STATE: Record<AdminSessionState, { label: string; tone: "success" | "info" | "warning" | "danger" | "neutral" | "primary" }> = {
  live: { label: "Live now", tone: "success" },
  upcoming: { label: "Confirmed", tone: "info" },
  requested: { label: "Waiting to confirm", tone: "warning" },
  completed: { label: "Completed", tone: "primary" },
  missed: { label: "Not marked done", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

const loadSessions = () => adminFetch<AdminSession[]>("/api/admin/sessions");

/** Every scheduled swap session: what's coming, what happened, and what was missed. */
export function SessionsAdminView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const { data, error, loading, reload } = useAdminData(loadSessions, "/api/admin/sessions");
  const now = useNow();
  const [tab, setTab] = useState<Tab>("Upcoming");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const counts = useMemo(() => {
    const all = data ?? [];
    const count = (...states: AdminSessionState[]) => all.filter((row) => states.includes(row.state)).length;
    const weekAgo = now - 7 * 86_400_000;
    return {
      upcoming: count("live", "upcoming"),
      completedWeek: all.filter((row) => row.state === "completed" && Date.parse(row.completedAt ?? row.startsAt) >= weekAgo).length,
      missed: count("missed"),
      hours: Math.round(all.filter((row) => row.state === "completed").reduce((sum, row) => sum + row.minutes, 0) / 60),
    };
  }, [data, now]);

  const rows = useMemo(() => {
    const states = TAB_STATES[tab];
    const search = query.trim().toLowerCase();
    const shown = (data ?? []).filter((row) => (!states || states.includes(row.state)) && (!search || `${row.topic} ${row.teacher.name} ${row.learner.name}`.toLowerCase().includes(search)));
    // Upcoming reads soonest first; everything else newest first.
    return tab === "Upcoming" || tab === "Requested" ? [...shown].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)) : shown;
  }, [data, tab, query]);

  function askCancel(row: AdminSession) {
    setConfirm({
      title: "Cancel this session?",
      description: `${row.teacher.name} and ${row.learner.name} will both be told, with your reason, in a notification and in their chat.`,
      confirmLabel: "Cancel session",
      danger: true,
      reason: "required",
      onConfirm: async (reason) => {
        try {
          const result = await adminFetch<{ warning?: string }>(`/api/admin/sessions/${row.id}`, { method: "PATCH", body: { action: "cancel", reason } });
          setNotice({ tone: "success", message: `The session was cancelled.${result.warning ? ` ${result.warning}` : ""}` });
        } catch (actionError) {
          setNotice({ tone: "error", message: actionError instanceof Error ? actionError.message : "That didn't work." });
        }
        await reload();
      },
    });
  }

  return (
    <>
      <PageHeader actions={<ExportMenu allRows={data} columns={SESSION_COLUMNS} dataset="swap-sessions" rows={rows} title="Swap sessions" />} description="Lessons members booked with each other in their swaps." title="Swap sessions" />
      {notice && <div className="mb-4"><AuthAlert message={notice.message} tone={notice.tone} /></div>}

      {data && (
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          <StatCard icon={CalendarClock} label="Coming up" note="Confirmed, not yet held" value={counts.upcoming} />
          <StatCard icon={CheckCircle2} label="Done this week" note="Marked complete" value={counts.completedWeek} />
          <StatCard icon={Clock3} label="Hours taught" note="Across all completed sessions" value={counts.hours} />
          <StatCard icon={XCircle} label="Not marked done" note="A day past the end" tone={counts.missed > 0 ? "danger" : undefined} value={counts.missed} />
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
          <SegmentedTabs id="admin-sessions" label="Session state" onChange={setTab} tabs={TABS} value={tab} />
        </div>
        <span className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
          <Input aria-label="Search sessions" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Topic or member" type="search" value={query} />
        </span>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading sessions" rows={6} />}
        {data && rows.length === 0 && <EmptyState icon={CalendarClock} text="Nothing matches this view." title="No sessions" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => (
            <li className="grid gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-(--surface-2) sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5" key={row.id}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold">{row.topic}</strong>
                  <Badge tone={STATE[row.state].tone}>{row.state === "live" && <Radio size={11} />} {STATE[row.state].label}</Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-(--text-muted)">
                  <Link className="font-semibold text-(--text) hover:underline" href={`/admin/users/${row.teacher.id}`}>{row.teacher.name}</Link> teaches{" "}
                  <Link className="font-semibold text-(--text) hover:underline" href={`/admin/users/${row.learner.id}`}>{row.learner.name}</Link>
                </p>
                <small className="text-xs text-(--text-subtle)">{formatDateTime(row.startsAt)} · {row.minutes} min · booked by {row.proposedBy}</small>
              </div>
              {canEdit && (row.state === "requested" || row.state === "upcoming") && (
                <Button className="justify-self-start sm:justify-self-end" onClick={() => askCancel(row)} size="sm" type="button" variant="outline"><XCircle size={14} /> Cancel</Button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
