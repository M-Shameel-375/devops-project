"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { LISTING_COLUMNS } from "@/modules/admin/lib/export-columns";
import { BookOpenCheck, EyeOff, GraduationCap, RotateCcw, Search, ShieldAlert, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, Card, EmptyState, ErrorNote, formatDate, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { hasAccess } from "@/modules/admin/lib/permissions";
import { labelFor, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import type { AdminListing } from "@/modules/admin/lib/api-types";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";

const TABS = ["Active", "Taken down", "Archived", "All"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATUS: Record<Tab, string> = { Active: "active", "Taken down": "removed", Archived: "archived", All: "all" };

export function ListingsView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const [tab, setTab] = useState<Tab>("Active");
  const [type, setType] = useState("all");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const load = useCallback(() => adminFetch<AdminListing[]>(`/api/admin/listings?status=${TAB_STATUS[tab]}&type=${type}`), [tab, type]);
  const { data, error, loading, reload } = useAdminData(load, `/api/admin/listings?status=${TAB_STATUS[tab]}&type=${type}`);

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data ?? []).filter((row) => !search || `${row.skillName} ${row.category} ${row.owner.name} ${row.owner.username}`.toLowerCase().includes(search));
  }, [data, query]);

  function ask(row: AdminListing, action: "remove" | "restore") {
    const removing = action === "remove";
    setConfirm({
      title: removing ? `Take down ${row.skillName}?` : `Restore ${row.skillName}?`,
      description: removing
        ? `${row.owner.name} will be told, and it disappears from Explore and matching until you restore it.`
        : `${row.owner.name} will be told, and it can appear in Explore and matching again.`,
      confirmLabel: removing ? "Take down" : "Restore",
      danger: removing,
      reason: removing ? "required" : "optional",
      onConfirm: async (reason) => {
        try {
          const result = await adminFetch<{ warning?: string }>(`/api/admin/listings/${row.id}`, { method: "PATCH", body: { action, reason: reason || undefined } });
          setNotice({ tone: "success", message: `${row.skillName} was ${removing ? "taken down" : "restored"}.${result.warning ? ` ${result.warning}` : ""}` });
        } catch (actionError) {
          setNotice({ tone: "error", message: actionError instanceof Error ? actionError.message : "That didn't work." });
        }
        await reload();
      },
    });
  }

  return (
    <>
      <PageHeader actions={<ExportMenu allRows={data} columns={LISTING_COLUMNS} dataset="skill-listings" rows={rows} title="Skill listings" />} description="Every member's swap posts. They go live as soon as they're created. Take down anything that breaks the rules." title="Skill listings" />

      {notice && <div className="mb-4"><AuthAlert message={notice.message} tone={notice.tone} /></div>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="admin-listings" label="Listing status" onChange={setTab} tabs={TABS} value={tab} />
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <span className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
            <Input aria-label="Search listings" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Skill or member" type="search" value={query} />
          </span>
          <Select ariaLabel="Type" className="w-36" onChange={setType} options={[{ value: "all", label: "All types" }, { value: "teach", label: "Offers" }, { value: "learn", label: "Requests" }]} value={type} />
        </div>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading listings" rows={6} />}
        {data && rows.length === 0 && <EmptyState icon={BookOpenCheck} text="Nothing matches this view." title="No listings" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => {
            const teaching = row.type === "teach";

            return (
              <li className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-(--surface-2)" key={row.id}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">{teaching ? <Sparkles size={16} /> : <GraduationCap size={16} />}</span>
                <span className="grid min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-semibold">{row.skillName}</strong>
                    <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Offer" : "Request"}</Badge>
                    {row.moderationStatus === "removed" && <Badge tone="danger"><ShieldAlert size={12} /> Taken down</Badge>}
                    {row.archivedAt && <Badge>Archived by owner</Badge>}
                    {row.visibility === "hidden" && !row.archivedAt && <Badge><EyeOff size={12} /> Paused</Badge>}
                  </span>
                  <small className="text-[13px] text-(--text-muted)">
                    <Link className="font-semibold hover:underline" href={`/admin/users/${row.owner.id}`}>{row.owner.name}</Link>
                    {" · "}{row.category} · {labelFor(SKILL_LEVELS, row.level)} · {formatDate(row.createdAt)}
                  </small>
                  {(row.exchange.length > 0 || row.openToAny) && (
                    <small className="text-[13px] text-(--text-muted)">
                      {teaching ? "Wants to learn" : "Can teach back"}: <span className="font-semibold text-(--text)">{[...row.exchange, ...(row.openToAny ? ["open to anything"] : [])].join(", ")}</span>
                    </small>
                  )}
                  {row.moderationReason && <small className="text-[13px] text-(--danger)">Reason: {row.moderationReason}</small>}
                </span>
                {canEdit && row.moderationStatus === "active" && !row.archivedAt && (
                  <Button onClick={() => ask(row, "remove")} size="sm" type="button" variant="outline"><ShieldAlert size={14} /> Take down</Button>
                )}
                {canEdit && row.moderationStatus === "removed" && (
                  <Button onClick={() => ask(row, "restore")} size="sm" type="button" variant="outline"><RotateCcw size={14} /> Restore</Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
