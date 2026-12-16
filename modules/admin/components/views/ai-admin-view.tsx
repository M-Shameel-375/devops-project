"use client";

import { AlertTriangle, Bot, Clock3, FileText, Lock, MessageCircleQuestion, Sparkles, Users } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { Badge, Card, CardHeader, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs, StatCard } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import type { AdminAiOverview, AdminAiRequest, AdminAiSettings } from "@/modules/admin/lib/api-types";
import { AI_REQUEST_COLUMNS } from "@/modules/admin/lib/export-columns";
import { hasAccess } from "@/modules/admin/lib/permissions";

const TABS = ["All", "Questions", "Notes", "Problems"] as const;
type Tab = (typeof TABS)[number];

const STATUS: Record<AdminAiRequest["status"], { label: string; tone: "success" | "danger" | "warning" | "neutral" }> = {
  ok: { label: "Answered", tone: "success" },
  error: { label: "Failed", tone: "danger" },
  limited: { label: "Daily limit", tone: "warning" },
  disabled: { label: "Turned off", tone: "neutral" },
  refused: { label: "Blocked by rules", tone: "warning" },
};

const load = () => adminFetch<AdminAiOverview>("/api/admin/ai");

function DailyChart({ days }: { days: AdminAiOverview["daily"] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((day) => day.asks + day.notes));
  const shown = hovered === null ? null : days[hovered];
  const label = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <div className="flex items-center gap-3 text-(--text-muted)">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-(--primary-solid)" /> Questions</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-(--accent-2)" /> Notes</span>
        </div>
        <span className="min-h-5 font-semibold tabular-nums">
          {shown ? `${label(shown.date)}: ${shown.asks} questions, ${shown.notes} notes${shown.failed ? `, ${shown.failed} failed` : ""}` : "Last 14 days"}
        </span>
      </div>
      <div className="flex h-36 items-end gap-1 sm:gap-1.5" onMouseLeave={() => setHovered(null)}>
        {days.map((day, index) => {
          const total = day.asks + day.notes;
          return (
            <button
              aria-label={`${label(day.date)}: ${day.asks} questions, ${day.notes} notes`}
              className="group flex h-full min-w-0 flex-1 flex-col justify-end rounded-sm focus-visible:outline-2 focus-visible:outline-(--primary-solid)"
              key={day.date}
              onBlur={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onMouseEnter={() => setHovered(index)}
              type="button"
            >
              <span className={cn("flex w-full flex-col justify-end gap-[2px] transition-opacity duration-150", hovered !== null && hovered !== index && "opacity-50")} style={{ height: `${(total / max) * 100}%` }}>
                {day.notes > 0 && <span className="w-full rounded-t-[4px] bg-(--accent-2)" style={{ flexGrow: day.notes }} />}
                {day.asks > 0 && <span className={cn("w-full bg-(--primary-solid)", day.notes === 0 && "rounded-t-[4px]")} style={{ flexGrow: day.asks }} />}
              </span>
              {total === 0 && <span className="h-[2px] w-full rounded-full bg-(--line)" />}
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-(--text-subtle)">
        <span>{label(days[0].date)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

function SettingsCard({ settings, canEdit, onSaved }: { settings: AdminAiSettings; canEdit: boolean; onSaved: (settings: AdminAiSettings) => void }) {
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);

  const changed = draft.assistantEnabled !== settings.assistantEnabled || draft.notesEnabled !== settings.notesEnabled || draft.dailyAsks !== settings.dailyAsks || draft.dailyNotes !== settings.dailyNotes;
  const valid = draft.dailyAsks >= 1 && draft.dailyAsks <= 500 && draft.dailyNotes >= 1 && draft.dailyNotes <= 100;

  async function save() {
    setSaving(true);
    try {
      const result = await adminFetch<{ settings: AdminAiSettings; warning?: string }>("/api/admin/ai", { method: "PATCH", body: { assistantEnabled: draft.assistantEnabled, notesEnabled: draft.notesEnabled, dailyAsks: draft.dailyAsks, dailyNotes: draft.dailyNotes } });
      onSaved(result.settings);
      toast.success(result.warning ?? "AI settings saved. They apply within 30 seconds.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const row = "flex items-center justify-between gap-4 py-3";
  return (
    <Card>
      <CardHeader description={canEdit ? "Changes are recorded in the audit log." : "Your access level is view only."} title="Settings" />
      <div className="divide-y divide-(--line) px-5">
        <label className={row}>
          <span className="grid">
            <strong className="text-sm">AI assistant in chats</strong>
            <small className="text-[13px] text-(--text-muted)">Members can ask questions, privately or for both people.</small>
          </span>
          <Switch checked={draft.assistantEnabled} disabled={!canEdit} onCheckedChange={(value) => setDraft({ ...draft, assistantEnabled: value })} />
        </label>
        <label className={row}>
          <span className="grid">
            <strong className="text-sm">AI notes</strong>
            <small className="text-[13px] text-(--text-muted)">One-click study notes from a whole chat.</small>
          </span>
          <Switch checked={draft.notesEnabled} disabled={!canEdit} onCheckedChange={(value) => setDraft({ ...draft, notesEnabled: value })} />
        </label>
        <div className="grid grid-cols-2 gap-3 py-3">
          <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
            Questions per member a day
            <Input className="h-10 font-normal text-(--text)" disabled={!canEdit} max={500} min={1} onChange={(event) => setDraft({ ...draft, dailyAsks: Number(event.target.value) })} type="number" value={draft.dailyAsks} />
          </label>
          <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
            Notes per member a day
            <Input className="h-10 font-normal text-(--text)" disabled={!canEdit} max={100} min={1} onChange={(event) => setDraft({ ...draft, dailyNotes: Number(event.target.value) })} type="number" value={draft.dailyNotes} />
          </label>
        </div>
      </div>
      {canEdit && (
        <div className="flex justify-end gap-2 border-t border-(--line) px-5 py-3">
          <Button disabled={!changed || saving} onClick={() => setDraft(settings)} size="sm" type="button" variant="outline">Reset</Button>
          <Button disabled={!changed || !valid || saving} onClick={() => void save()} size="sm" type="button">{saving ? "Saving" : "Save settings"}</Button>
        </div>
      )}
    </Card>
  );
}

/** AI assistant settings and usage. Admins never see the questions or answers, only that they happened. */
export function AiAdminView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const { data, error, loading, reload } = useAdminData(load, "/api/admin/ai");
  const [tab, setTab] = useState<Tab>("All");

  const rows = useMemo(() => (data?.requests ?? []).filter((row) => (tab === "All" ? true : tab === "Questions" ? row.kind === "ask" : tab === "Notes" ? row.kind === "notes" : row.status !== "ok")), [data, tab]);
  const onSaved = useCallback(() => void reload(), [reload]);
  const stats = data?.stats;

  return (
    <>
      <PageHeader
        actions={<ExportMenu allRows={data?.requests} columns={AI_REQUEST_COLUMNS} dataset="ai-usage" rows={data ? rows : null} title="AI usage" />}
        description="The chat AI assistant and AI notes: switch them on or off, set daily limits and watch usage."
        title="AI assistant"
      />

      {error && <ErrorNote message={error} />}
      {loading && !data && <Card><RowsSkeleton label="Loading AI usage" rows={6} /></Card>}

      {data && stats && (
        <div className="grid gap-4">
          <Card className="flex flex-wrap items-center gap-3 p-4" title={data.provider ? `Tried in order: ${data.provider.backups.join(" · ")}` : undefined}>
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", data.provider ? "bg-(--success-soft) text-(--success)" : "bg-(--warning-soft) text-(--warning)")}><Bot size={18} /></span>
            <span className="grid min-w-0 flex-1">
              <strong className="text-sm">{data.provider ? `Connected to ${data.provider.provider === "gemini" ? "Google Gemini" : data.provider.provider === "openrouter" ? "OpenRouter" : "a custom provider"}` : "No AI provider is set up"}</strong>
              <small className="text-[13px] text-(--text-muted)">{data.provider ? `Model: ${data.provider.model}` : "Add GEMINI_API_KEY or OPENROUTER_API_KEY to the server environment, then redeploy."}</small>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-(--surface-2) px-2 py-1 text-xs text-(--text-muted)"><Lock size={12} /> Questions and answers stay private. Only usage is recorded.</span>
          </Card>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={MessageCircleQuestion} label="Questions today" note={`${stats.peopleToday} ${stats.peopleToday === 1 ? "member" : "members"} used AI today`} value={stats.asksToday} />
            <StatCard icon={FileText} label="Notes today" note={`${stats.notes} notes made in total`} value={stats.notesToday} />
            <StatCard icon={AlertTriangle} label="Failed today" note={`${stats.limitedToday} stopped by the daily limit`} tone={stats.failedToday ? "danger" : undefined} value={stats.failedToday} />
            <StatCard icon={Sparkles} label="Answers in 30 days" note={`${stats.sharedShare}% shared with both people`} value={stats.requests30d} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader description={`${stats.tokens30d.toLocaleString()} tokens used in 30 days${stats.averageLatencyMs ? ` · answers take ${(stats.averageLatencyMs / 1000).toFixed(1)}s on average` : ""}`} title="Usage" />
              <DailyChart days={data.daily} />
            </Card>
            <SettingsCard canEdit={canEdit} key={data.settings.updatedAt ?? "default"} onSaved={onSaved} settings={data.settings} />
          </div>

          <Card>
            <CardHeader description="Most AI requests in the last 30 days." title="Most active members" />
            {data.topUsers.length === 0 ? (
              <EmptyState icon={Users} text="Nobody has used the AI assistant yet." title="No usage yet" />
            ) : (
              <ol className="divide-y divide-(--line)">
                {data.topUsers.map((user, index) => (
                  <li className="flex items-center gap-3 px-5 py-2.5 text-sm" key={user.id}>
                    <span className="w-5 text-(--text-subtle) tabular-nums">{index + 1}</span>
                    <a className="min-w-0 flex-1 truncate font-semibold hover:text-(--primary-text)" href={`/admin/users/${user.id}`}>{user.name}</a>
                    <span className="text-(--text-muted) tabular-nums">{user.requests}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--line) px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-heading text-base font-semibold">Request log</h2>
                <p className="text-[13px] text-(--text-muted)">Newest first, up to 500 from the last 30 days.</p>
              </div>
              <SegmentedTabs id="ai-requests" label="Filter requests" onChange={setTab} tabs={TABS} value={tab} />
            </div>
            {rows.length === 0 ? (
              <EmptyState icon={Clock3} text="Nothing matches this filter yet." title="No requests" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-(--surface-2) text-xs text-(--text-muted)">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Time</th>
                      <th className="px-3 py-2.5 font-semibold">Member</th>
                      <th className="px-3 py-2.5 font-semibold">Type</th>
                      <th className="px-3 py-2.5 font-semibold">Visible to</th>
                      <th className="px-3 py-2.5 font-semibold">Result</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Tokens · time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-(--line)">
                    {rows.slice(0, 200).map((row) => (
                      <tr className="align-top" key={row.id}>
                        <td className="px-5 py-2.5 whitespace-nowrap text-(--text-muted)">{formatDateTime(row.createdAt)}</td>
                        <td className="px-3 py-2.5">{row.userId ? <a className="font-semibold hover:text-(--primary-text)" href={`/admin/users/${row.userId}`}>{row.user}</a> : row.user}</td>
                        <td className="px-3 py-2.5">{row.kind === "ask" ? "Question" : "Notes"}</td>
                        <td className="px-3 py-2.5 text-(--text-muted)">{row.visibility === "shared" ? "Both people" : "Only them"}</td>
                        <td className="px-3 py-2.5">
                          <Badge tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Badge>
                          {row.error && <p className="mt-1 max-w-xs truncate text-xs text-(--text-subtle)" title={row.error}>{row.error}</p>}
                        </td>
                        <td className="px-5 py-2.5 text-right whitespace-nowrap text-(--text-muted) tabular-nums">
                          {row.promptTokens !== null || row.completionTokens !== null ? (row.promptTokens ?? 0) + (row.completionTokens ?? 0) : "–"} · {row.latencyMs ? `${(row.latencyMs / 1000).toFixed(1)}s` : "–"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length > 200 && <p className="border-t border-(--line) px-5 py-2.5 text-[13px] text-(--text-muted)">Showing 200 of {rows.length}. Export to see them all.</p>}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
