"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { AUDIT_COLUMNS } from "@/modules/admin/lib/export-columns";
import { ScrollText, Search } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import type { AuditRow } from "@/modules/admin/server/admin-log";
import { AUDIT_ACTIONS, type AuditAction } from "@/modules/admin/lib/permissions";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";

const TABS = ["All", "Accounts", "Access", "Admins", "Content", "Safety"] as const;
type Tab = (typeof TABS)[number];
const TONES = { danger: "danger", good: "success", neutral: "neutral" } as const;

export function AuditView() {
  const load = useCallback(() => adminFetch<AuditRow[]>("/api/admin/audit"), []);
  const { data, error, loading } = useAdminData(load, "/api/admin/audit");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();

    return (data ?? []).filter((row) => {
      const action = AUDIT_ACTIONS[row.action as AuditAction];
      const inTab = tab === "All" || action?.category === tab;

      return inTab && (!search || `${action?.label ?? row.action} ${row.actor} ${row.target} ${row.reason ?? ""}`.toLowerCase().includes(search));
    });
  }, [data, tab, query]);

  return (
    <>
      <PageHeader actions={<ExportMenu allRows={data} columns={AUDIT_COLUMNS} dataset="audit-log" label="Export log" rows={rows} title="Audit log" />} description="Every action administrators have taken. Entries can't be edited." title="Audit log" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="audit" label="Log category" onChange={setTab} tabs={TABS} value={tab} />
        <span className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
          <Input aria-label="Search the audit log" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search" type="search" value={query} />
        </span>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading audit log" rows={8} />}
        {data && rows.length === 0 && <EmptyState icon={ScrollText} text="Nothing matches this view yet." title="No entries" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => {
            const action = AUDIT_ACTIONS[row.action as AuditAction];

            return (
              <li className="grid gap-x-4 gap-y-1 px-5 py-3.5 transition-colors duration-150 hover:bg-(--surface-2) sm:grid-cols-[minmax(0,1fr)_auto]" key={row.id}>
                <div className="min-w-0">
                  <Badge tone={action ? TONES[action.tone] : "neutral"}>{action?.label ?? row.action}</Badge>
                  <p className="mt-1.5 text-sm wrap-anywhere">
                    <strong className="font-semibold">{row.actor}</strong>
                    <span className="text-(--text-muted)"> on </span>
                    <strong className="font-semibold">{row.target}</strong>
                  </p>
                  {row.reason && <p className="mt-0.5 text-[13px] wrap-anywhere text-(--text-muted)">Reason: {row.reason}</p>}
                </div>
                <small className="text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</small>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
