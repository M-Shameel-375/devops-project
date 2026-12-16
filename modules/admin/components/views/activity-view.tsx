"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { ACTIVITY_COLUMNS } from "@/modules/admin/lib/export-columns";
import { Activity, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { useAdminData } from "@/modules/admin/lib/admin-api";
import { Badge, Card, EmptyState, formatDateTime, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { fetchAllActivity } from "@/modules/admin/components/admin-data";

const CATEGORY_TONES = { Security: "warning", Skills: "primary", Swaps: "info", Account: "neutral" } as const;

export function ActivityLogsView() {
  const { data, loading } = useAdminData(fetchAllActivity);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();

    return (data ?? []).filter(
      (row) =>
        (category === "All" || row.category === category) &&
        (!search || `${row.user} ${row.email} ${row.event} ${row.detail}`.toLowerCase().includes(search)),
    );
  }, [data, query, category]);

  return (
    <>
      <PageHeader actions={<ExportMenu allRows={data} columns={ACTIVITY_COLUMNS} dataset="activity-logs" rows={rows} title="Activity logs" />} description="What users are doing across Skill-Verse." title="Activity logs" />
      <Card>
        <div className="grid gap-3 border-b border-(--line) p-4 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-end">
          <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
            Search
            <span className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <Input className="h-10 pl-9 font-normal" onChange={(event) => setQuery(event.target.value)} placeholder="User, email or event" type="search" value={query} />
            </span>
          </label>
          <Select label="Category" onChange={setCategory} options={["All", "Account", "Skills", "Swaps", "Security"]} value={category} />
        </div>

        {loading && !data && <RowsSkeleton label="Loading activity" />}
        {data && rows.length === 0 && <EmptyState icon={Activity} text="Try a different search or category." title="No activity found" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => (
            <li className="grid gap-x-4 gap-y-1 px-5 py-3 transition-colors duration-150 hover:bg-(--surface-2) sm:grid-cols-[minmax(0,1fr)_auto]" key={row.id}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold">{row.event}</strong>
                  <Badge tone={CATEGORY_TONES[row.category]}>{row.category}</Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-(--text-muted)">{row.detail}</p>
                <p className="mt-0.5 truncate text-[13px] text-(--text-subtle)">
                  {row.user} · {row.email}
                </p>
              </div>
              <small className="text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</small>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
