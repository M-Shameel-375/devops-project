"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { TRUST_HISTORY_COLUMNS } from "@/modules/admin/lib/export-columns";
import { Minus, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { useCallback, useState } from "react";

import { Card, CardHeader, EmptyState, ErrorNote, formatDateTime, RowsSkeleton } from "@/components/app-ui/primitives";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import type { AdminTrust } from "@/modules/admin/lib/api-types";

const PART_LABELS: Record<string, string> = {
  reviews: "Partner reviews",
  sessions: "Completed sessions",
  reliability: "Shows up to sessions",
  profile: "Complete profile",
  tenure: "Time on Skill-Verse",
};

const SOURCES: Record<string, string> = { admin: "Admin", swap: "Swap activity", profile: "Profile change", dashboard: "Daily check" };

/**
 * How a member's Trust Score is made up, its history, and an admin adjustment on top.
 * Adjustments are for cases the formula can't see (a verified teacher, an abuse pattern),
 * always with a reason, and they show in the member's history and the audit log.
 */
export function UserTrustTab({ userId, canEdit, refusal }: { userId: string; canEdit: boolean; refusal: string | null }) {
  const url = `/api/admin/users/${userId}/trust`;
  const load = useCallback(() => adminFetch<AdminTrust>(url), [url]);
  const { data, error, loading, setData } = useAdminData(load, url);
  const [draft, setDraft] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const adjustment = draft ?? data?.adjustment ?? 0;
  const limit = data?.limit ?? 30;
  const changed = data !== null && adjustment !== data.adjustment;

  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setNotice(null);
    try {
      const result = await adminFetch<AdminTrust>(url, { method: "PATCH", body });
      setData(result);
      setDraft(null);
      setReason("");
      setNotice({ tone: "success", message: result.warning ? `${done} ${result.warning}` : done });
    } catch (sendError) {
      setNotice({ tone: "error", message: sendError instanceof Error ? sendError.message : "That didn't work." });
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorNote message={error} />;
  if (loading && !data) return <Card><RowsSkeleton label="Loading Trust Score" rows={5} /></Card>;
  if (!data) return null;

  const editable = canEdit && !refusal;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader
          actions={editable ? <Button disabled={busy} onClick={() => void send({ action: "recalculate" }, "Trust Score recalculated.")} size="sm" type="button" variant="outline"><RefreshCw size={14} /> Recalculate</Button> : undefined}
          description={data.saved !== data.score ? `Shown to members as ${data.saved}. Recalculate to update it.` : "What members see on this profile."}
          title={`Trust Score ${data.score}`}
        />
        <ul className="grid gap-3 p-5">
          {data.parts.map((part) => (
            <li key={part.key}>
              <div className="mb-1 flex justify-between gap-3 text-[13px]">
                <span className="font-semibold">{PART_LABELS[part.key] ?? part.key}</span>
                <span className="text-(--text-muted) tabular-nums">{part.points} / {part.weight}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
                <span className="block h-full rounded-full bg-(--primary-solid)" style={{ width: `${Math.min(100, (part.points / part.weight) * 100)}%` }} />
              </div>
            </li>
          ))}
          {data.penalty > 0 && <li className="flex justify-between text-[13px]"><span className="font-semibold text-(--danger)">Upheld reports</span><span className="text-(--danger) tabular-nums">-{data.penalty}</span></li>}
          <li className="flex justify-between border-t border-(--line) pt-3 text-[13px]">
            <span className="font-semibold">Admin adjustment</span>
            <span className={cn("tabular-nums", data.adjustment > 0 ? "text-(--success)" : data.adjustment < 0 ? "text-(--danger)" : "text-(--text-muted)")}>{data.adjustment > 0 ? "+" : ""}{data.adjustment}</span>
          </li>
        </ul>
        {data.parts.length === 0 && <p className="px-5 pb-5 text-[13px] text-(--text-muted)">Suspended accounts have a Trust Score of 0.</p>}
      </Card>

      <div className="grid content-start gap-4">
        <Card>
          <CardHeader description={`Add or take off up to ${limit} points, for things the formula can't see. Always give a reason.`} title="Adjust by hand" />
          <div className="grid gap-4 p-5">
            {notice && <AuthAlert message={notice.message} tone={notice.tone} />}
            <div className="flex items-center gap-3">
              <Button aria-label="Take a point off" disabled={!editable || adjustment <= -limit} onClick={() => setDraft(Math.max(-limit, adjustment - 1))} size="icon" type="button" variant="outline"><Minus size={16} /></Button>
              <input
                aria-label="Adjustment in points"
                className="h-10 w-20 rounded-lg border border-(--line-strong) bg-(--surface) text-center font-heading text-lg font-semibold tabular-nums outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow) disabled:opacity-60"
                disabled={!editable}
                max={limit}
                min={-limit}
                onChange={(event) => setDraft(Math.max(-limit, Math.min(limit, Math.round(Number(event.target.value) || 0))))}
                type="number"
                value={adjustment}
              />
              <Button aria-label="Add a point" disabled={!editable || adjustment >= limit} onClick={() => setDraft(Math.min(limit, adjustment + 1))} size="icon" type="button" variant="outline"><Plus size={16} /></Button>
              <input aria-label="Adjustment slider" className="min-w-0 flex-1 accent-(--primary-solid)" disabled={!editable} max={limit} min={-limit} onChange={(event) => setDraft(Number(event.target.value))} type="range" value={adjustment} />
            </div>
            <label className="grid gap-1.5 text-[13px] font-semibold">
              Reason
              <input className="h-10 rounded-lg border border-(--line-strong) bg-(--surface) px-3 text-sm font-normal outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow) disabled:opacity-60" disabled={!editable} maxLength={300} onChange={(event) => setReason(event.target.value)} placeholder="For example: verified teaching certificate" value={reason} />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <small className="text-[13px] text-(--text-muted)">{refusal ?? (canEdit ? "The member sees the new score straight away." : "Your access level is view only.")}</small>
              <Button disabled={!editable || busy || !changed || reason.trim().length < 3} onClick={() => void send({ action: "adjust", adjustment, reason: reason.trim() }, "Adjustment saved.")} type="button">
                Save adjustment
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader actions={<ExportMenu columns={TRUST_HISTORY_COLUMNS} dataset="trust-history" rows={data.history} title="Trust Score history" />} description="Each time the score changed, and why" title="History" />
          {data.history.length === 0 ? (
            <EmptyState icon={ShieldCheck} text="Changes show up here as the member uses Skill-Verse." title="No changes yet" />
          ) : (
            <ul className="divide-y divide-(--line)">
              {data.history.map((row) => (
                <li className="flex items-start justify-between gap-3 px-5 py-3" key={row.id}>
                  <span className="grid min-w-0 gap-0.5">
                    <strong className="text-sm font-semibold tabular-nums">{row.from} → {row.to}</strong>
                    <span className="text-[13px] text-(--text-muted) wrap-anywhere">{SOURCES[row.source] ?? row.source}{row.reason && ` · ${row.reason}`}</span>
                  </span>
                  <small className="shrink-0 text-xs text-(--text-subtle)">{formatDateTime(row.at)}</small>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
