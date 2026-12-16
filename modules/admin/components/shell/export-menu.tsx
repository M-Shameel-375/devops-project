"use client";

import { Braces, Download, FileSpreadsheet, FileText, Loader2, Sheet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import { exportRows, FORMAT_LABELS, type ExportColumn, type ExportFormat } from "@/modules/admin/lib/export";

const FORMATS: { value: ExportFormat; icon: typeof FileText }[] = [
  { value: "csv", icon: Sheet },
  { value: "xlsx", icon: FileSpreadsheet },
  { value: "pdf", icon: FileText },
  { value: "json", icon: Braces },
];

type Scope = "view" | "all";

interface ExportMenuProps<T> {
  /** Short name for the file and the audit log, for example "users". */
  dataset: string;
  title: string;
  columns: ExportColumn<T>[];
  /** The rows on screen, with the current tab, search and filters applied. */
  rows: T[] | null | undefined;
  /** Every row, ignoring filters. When given, the admin can choose. */
  allRows?: T[] | null;
  label?: string;
}

/**
 * The Export button on admin pages. Each export is recorded in the audit log,
 * because it copies member data out of Skill-Verse.
 */
export function ExportMenu<T>({ dataset, title, columns, rows, allRows, label = "Export" }: ExportMenuProps<T>) {
  const admin = useAdmin();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [scope, setScope] = useState<Scope>("view");
  const [working, setWorking] = useState(false);

  const filtered = allRows && rows && allRows.length !== rows.length;
  const chosen = (scope === "all" && allRows ? allRows : rows) ?? [];

  async function run() {
    if (!chosen.length) return;
    setWorking(true);
    try {
      await exportRows({ title, dataset, columns, rows: chosen, exportedBy: admin.email || admin.name }, format);
      void fetch("/api/admin/exports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataset, title, format, rows: chosen.length, scope: filtered ? scope : "all" }),
      }).catch(() => undefined);
      toast.success(`${title} exported as ${FORMAT_LABELS[format].label}.`);
      setOpen(false);
    } catch (error) {
      console.error("Export failed.", error);
      toast.error("The export couldn't be made. Please try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <Button disabled={!rows} onClick={() => setOpen(true)} size="sm" type="button" variant="outline">
        <Download size={15} /> <span className="max-sm:sr-only">{label}</span>
      </Button>

      <Modal description="Download this data to analyse it elsewhere. Exports are recorded in the audit log." onClose={() => !working && setOpen(false)} open={open} title={`Export ${title.toLowerCase()}`}>
        <div className="grid gap-4">
          <div aria-label="File format" className="grid grid-cols-2 gap-2" role="radiogroup">
            {FORMATS.map(({ value, icon: Icon }) => (
              <button
                aria-checked={format === value}
                className={cn(
                  "grid gap-1 rounded-xl border-2 p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
                  format === value ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line) hover:border-(--line-strong)",
                )}
                key={value}
                onClick={() => setFormat(value)}
                role="radio"
                type="button"
              >
                <span className="flex items-center gap-2 text-sm font-semibold"><Icon size={16} /> {FORMAT_LABELS[value].label}</span>
                <span className="text-xs leading-snug text-(--text-muted)">{FORMAT_LABELS[value].hint}</span>
              </button>
            ))}
          </div>

          {filtered && (
            <div aria-label="Which rows" className="grid gap-1.5" role="radiogroup">
              {([
                ["view", `What's on screen (${rows?.length ?? 0} rows)`, "Keeps your current tab, search and filters."],
                ["all", `Everything loaded (${allRows?.length ?? 0} rows)`, "Ignores the tab and search."],
              ] as const).map(([value, heading, hint]) => (
                <label className={cn("flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors duration-150", scope === value ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line)")} key={value}>
                  <input checked={scope === value} className="mt-1 accent-(--primary-solid)" name={`${dataset}-scope`} onChange={() => setScope(value)} type="radio" />
                  <span className="grid">
                    <strong className="text-sm">{heading}</strong>
                    <small className="text-xs text-(--text-muted)">{hint}</small>
                  </span>
                </label>
              ))}
            </div>
          )}

          <p className="text-[13px] text-(--text-muted)">
            {chosen.length} {chosen.length === 1 ? "row" : "rows"}, {columns.length} columns. Handle the file with care: it can contain personal details.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button disabled={working} onClick={() => setOpen(false)} type="button" variant="outline">Cancel</Button>
            <Button disabled={working || chosen.length === 0} onClick={() => void run()} type="button">
              {working ? <Loader2 className="animate-spin" size={15} /> : <Download size={15} />} Download {FORMAT_LABELS[format].label}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
