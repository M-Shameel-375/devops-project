"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { REQUEST_COLUMNS } from "@/modules/admin/lib/export-columns";
import { Inbox, MessageSquareReply, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { hasAccess } from "@/modules/admin/lib/permissions";
import { SUPPORT_STATUS_LABELS, supportKindLabel, type AdminSupportRequest, type SupportStatus } from "@/shared/support/support";

const TABS = ["Open", "In progress", "Closed", "All"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATUS: Record<Tab, string> = { Open: "open", "In progress": "in_progress", Closed: "closed", All: "all" };
const TONES: Record<SupportStatus, "warning" | "info" | "neutral"> = { open: "warning", in_progress: "info", closed: "neutral" };
const STATUSES: SupportStatus[] = ["open", "in_progress", "closed"];

/** Answer one request: the member's message, your reply, and where it stands. */
function AnswerModal({ request, canEdit, onClose, onSaved }: { request: AdminSupportRequest | null; canEdit: boolean; onClose: () => void; onSaved: (message: string) => void }) {
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState<SupportStatus>("in_progress");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [shownFor, setShownFor] = useState<string | null>(null);

  // A fresh form for each request that's opened.
  if (request && shownFor !== request.id) {
    setShownFor(request.id);
    setReply("");
    setStatus(request.status === "open" ? "in_progress" : request.status);
    setError("");
  }

  async function save() {
    if (!request) return;
    setSaving(true);
    setError("");
    try {
      const result = await adminFetch<{ warning?: string }>(`/api/admin/requests/${request.id}`, { method: "PATCH", body: { status, ...(reply.trim() && { reply: reply.trim() }) } });
      onSaved(`${reply.trim() ? "Your answer was sent." : "The status was updated."} ${request.user.name.split(" ")[0]} gets a notification.${result.warning ? ` ${result.warning}` : ""}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "That didn't work.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal description={request ? `${supportKindLabel(request.kind)} · ${formatDateTime(request.createdAt)}` : undefined} onClose={onClose} open={Boolean(request)} title={request?.subject ?? "Request"}>
      {request && (
        <div className="grid gap-4">
          <div className="rounded-xl border border-(--line) bg-(--surface-2) p-3.5">
            <p className="mb-1.5 text-[13px] font-semibold text-(--text-muted)">
              From <Link className="text-(--text) hover:underline" href={`/admin/users/${request.user.id}`}>{request.user.name}</Link>
              {request.user.email && ` · ${request.user.email}`}
            </p>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{request.message}</p>
          </div>

          {request.reply && (
            <div className="rounded-xl border border-(--primary-soft-line) bg-(--primary-soft) p-3.5">
              <p className="mb-1.5 text-[13px] font-semibold text-(--on-primary-soft)">Answered by {request.repliedBy ?? "an admin"}{request.repliedAt && ` · ${formatDateTime(request.repliedAt)}`}</p>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{request.reply}</p>
            </div>
          )}

          {canEdit ? (
            <>
              <label className="grid gap-1.5 text-[13px] font-semibold">
                {request.reply ? "Send another answer" : "Your answer"}
                <textarea className="min-h-28 w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) p-3 text-sm font-normal outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={2000} onChange={(event) => setReply(event.target.value)} placeholder="Write the answer the member will see. Leave it empty to only change the status." value={reply} />
              </label>
              <fieldset>
                <legend className="mb-1.5 text-[13px] font-semibold">Status</legend>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((value) => (
                    <button aria-pressed={status === value} className={cn("h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150", status === value ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) bg-(--surface)")} key={value} onClick={() => setStatus(value)} type="button">
                      {SUPPORT_STATUS_LABELS[value]}
                    </button>
                  ))}
                </div>
              </fieldset>
              {error && <AuthAlert message={error} tone="error" />}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
                <Button disabled={saving || (!reply.trim() && status === request.status)} onClick={() => void save()} type="button">
                  <MessageSquareReply size={15} /> {reply.trim() ? "Send answer" : "Save status"}
                </Button>
              </div>
            </>
          ) : (
            <p className="text-[13px] text-(--text-muted)">Your access level is view only.</p>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Help requests from members: answer them, and move them from open to closed. */
export function RequestsAdminView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const [tab, setTab] = useState<Tab>("Open");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<AdminSupportRequest | null>(null);
  const [notice, setNotice] = useState("");

  const url = `/api/admin/requests?status=${TAB_STATUS[tab]}`;
  const load = useCallback(() => adminFetch<AdminSupportRequest[]>(url), [url]);
  const { data, error, loading, reload } = useAdminData(load, url);

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data ?? []).filter((row) => !search || `${row.user.name} ${row.user.email} ${row.subject} ${row.message}`.toLowerCase().includes(search));
  }, [data, query]);

  return (
    <>
      <PageHeader actions={<ExportMenu allRows={data} columns={REQUEST_COLUMNS} dataset="help-requests" rows={rows} title="Help requests" />} description="Questions, account problems and data requests members send from Help and support." title="Requests" />
      {notice && <div className="mb-4"><AuthAlert message={notice} tone="success" /></div>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="admin-requests" label="Request status" onChange={setTab} tabs={TABS} value={tab} />
        <span className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
          <Input aria-label="Search requests" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Member, email or subject" type="search" value={query} />
        </span>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading requests" rows={5} />}
        {data && rows.length === 0 && <EmptyState icon={Inbox} text={tab === "Open" ? "Nothing waiting for an answer." : "Nothing matches this view."} title="No requests" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => (
            <li key={row.id}>
              <button className="grid w-full gap-x-4 gap-y-1 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-(--surface-2) sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5" onClick={() => setOpen(row)} type="button">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-semibold">{row.subject}</strong>
                    <Badge tone={TONES[row.status]}>{SUPPORT_STATUS_LABELS[row.status]}</Badge>
                    {row.reply && <Badge tone="primary">Answered</Badge>}
                  </span>
                  <span className="mt-0.5 line-clamp-1 block text-[13px] text-(--text-muted)">{row.message}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-(--text-subtle)">{row.user.name} · {supportKindLabel(row.kind)}</span>
                </span>
                <small className="text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</small>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <AnswerModal
        canEdit={canEdit}
        onClose={() => setOpen(null)}
        onSaved={(message) => {
          setOpen(null);
          setNotice(message);
          void reload();
        }}
        request={open}
      />
    </>
  );
}
