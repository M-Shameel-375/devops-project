"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { REPORT_COLUMNS } from "@/modules/admin/lib/export-columns";
import { AlertTriangle, CheckCircle2, Flag, ImageIcon, Lock, MessageSquareWarning, Search, ShieldCheck, Trash2, Unlock, UserRound, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Drawer } from "@/components/app-ui/drawer";
import { Modal } from "@/components/app-ui/modal";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { REPORT_STATUS_LABELS, type AdminReport, type AdminReportDetail, type ReportStatus } from "@/modules/admin/lib/moderation";
import { hasAccess } from "@/modules/admin/lib/permissions";
import { REPORT_REASONS } from "@/shared/chat/chat";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";

const TABS = ["Open", "Resolved", "Dismissed", "All"] as const;
type Tab = (typeof TABS)[number];
type Notice = { tone: "success" | "error"; message: string } | null;

const STATUS_TONES: Record<ReportStatus, "warning" | "info" | "success" | "neutral"> = { pending: "warning", reviewing: "info", resolved: "success", dismissed: "neutral" };
const reasonLabel = (value: string) => REPORT_REASONS.find((item) => item.value === value)?.label ?? value;

function WarnForm({ name, onClose, onSubmit }: { name: string; onClose: () => void; onSubmit: (message: string) => Promise<void> }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    await onSubmit(message.trim());
    setSending(false);
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
        Message to {name}
        <textarea autoFocus className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal text-(--text) transition duration-150 outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={500} minLength={10} onChange={(event) => setMessage(event.target.value)} placeholder="Explain what was wrong and what happens if it continues." required rows={4} value={message} />
      </label>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={sending || message.trim().length < 10} type="submit" variant="destructive">{sending ? "Sending" : "Send warning"}</Button>
      </div>
    </form>
  );
}

function ReportDetail({ reportId, canEdit, onChanged }: { reportId: string; canEdit: boolean; onChanged: () => void }) {
  const [detail, setDetail] = useState<AdminReportDetail | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [warning, setWarning] = useState(false);

  const load = useCallback(async () => {
    try {
      setDetail(await adminFetch<AdminReportDetail>(`/api/admin/reports/${reportId}`));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load this report.");
    }
  }, [reportId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function run(label: string, url: string, body: unknown) {
    try {
      const result = await adminFetch<{ warning?: string }>(url, { method: "PATCH", body });
      setNotice({ tone: "success", message: `${label}${result.warning ? ` ${result.warning}` : ""}` });
    } catch (actionError) {
      setNotice({ tone: "error", message: actionError instanceof Error ? actionError.message : "That didn't work." });
    }
    await load();
    onChanged();
  }

  function close(status: "resolved" | "dismissed") {
    setConfirm({
      title: status === "resolved" ? "Resolve this report?" : "Dismiss this report?",
      description: status === "resolved" ? "The reporter is told that action was taken." : "The reporter is told no rule was broken.",
      confirmLabel: status === "resolved" ? "Resolve" : "Dismiss",
      reason: "optional",
      onConfirm: (note) => run(status === "resolved" ? "The report was resolved." : "The report was dismissed.", `/api/admin/reports/${reportId}`, { action: "status", status, note: note || undefined }),
    });
  }

  function removeMessage(messageId: string) {
    setConfirm({
      title: "Remove this message?",
      description: "Both members will see that it was removed. This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
      reason: "optional",
      onConfirm: (note) => run("The message was removed.", `/api/admin/reports/${reportId}`, { action: "remove_message", messageId, note: note || undefined }),
    });
  }

  function toggleChat() {
    if (!detail?.conversation) return;
    const locking = !detail.conversation.lockedAt;

    setConfirm({
      title: locking ? "Pause this chat?" : "Resume this chat?",
      description: locking ? "Neither member can send messages until you resume it. Both are told your reason." : "Both members can message again.",
      confirmLabel: locking ? "Pause chat" : "Resume chat",
      danger: locking,
      reason: locking ? "required" : "optional",
      onConfirm: (reason) => run(locking ? "The chat was paused." : "The chat was resumed.", `/api/admin/chats/${detail.conversation!.id}`, { action: locking ? "lock" : "unlock", reason: reason || undefined }),
    });
  }

  if (error) return <ErrorNote message={error} />;
  if (!detail) return <RowsSkeleton label="Loading report" rows={5} />;

  const open = detail.status === "pending" || detail.status === "reviewing";
  const nameOf = (id: string | null) => (id === detail.reported.id ? detail.reported.name : id === detail.reporter.id ? detail.reporter.name : "Removed account");

  return (
    <div className="grid gap-5 p-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATUS_TONES[detail.status]}>{REPORT_STATUS_LABELS[detail.status]}</Badge>
          <Badge tone="danger">{reasonLabel(detail.reason)}</Badge>
        </div>
        <h2 className="mt-2 font-heading text-lg font-semibold">Report about {detail.reported.name}</h2>
        <p className="text-[13px] text-(--text-muted)">Filed by {detail.reporter.name} on {formatDateTime(detail.createdAt)}</p>
      </div>

      {notice && <AuthAlert message={notice.message} tone={notice.tone} />}

      <dl className="grid gap-3 rounded-lg border border-(--line) p-3 text-sm">
        <div><dt className="text-xs font-semibold text-(--text-subtle)">What they said</dt><dd className="mt-0.5 whitespace-pre-wrap">{detail.description || "No details given."}</dd></div>
        <div><dt className="text-xs font-semibold text-(--text-subtle)">Reports against {detail.reported.name.split(" ")[0]}</dt><dd className="mt-0.5">{detail.reportsAgainst} in total</dd></div>
        {detail.resolutionNote && <div><dt className="text-xs font-semibold text-(--text-subtle)">Admin note</dt><dd className="mt-0.5">{detail.resolutionNote}</dd></div>}
      </dl>

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline"><Link href={`/admin/users/${detail.reported.id}`}><UserRound size={14} /> Open account</Link></Button>
        {canEdit && (
          <>
            <Button onClick={() => setWarning(true)} size="sm" type="button" variant="outline"><AlertTriangle size={14} /> Warn member</Button>
            {detail.conversation && (
              <Button onClick={toggleChat} size="sm" type="button" variant="outline">{detail.conversation.lockedAt ? <><Unlock size={14} /> Resume chat</> : <><Lock size={14} /> Pause chat</>}</Button>
            )}
            {open ? (
              <>
                <Button onClick={() => close("dismissed")} size="sm" type="button" variant="outline"><XCircle size={14} /> Dismiss</Button>
                <Button onClick={() => close("resolved")} size="sm" type="button"><CheckCircle2 size={14} /> Resolve</Button>
              </>
            ) : (
              <Button onClick={() => void run("The report was reopened.", `/api/admin/reports/${reportId}`, { action: "status", status: "reviewing" })} size="sm" type="button" variant="outline">Reopen</Button>
            )}
          </>
        )}
      </div>
      {canEdit && <p className="-mt-3 text-xs text-(--text-subtle)">To suspend the account, open it and use Suspend.</p>}

      {detail.conversationId && !canEdit && (
        <p className="rounded-lg bg-(--surface-2) px-3 py-2.5 text-[13px] text-(--text-muted)">Only editors can open the reported chat.</p>
      )}

      {detail.conversation && (
        <section>
          <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="text-(--primary-text)" size={15} /> Reported conversation</h3>
          <p className="mb-3 text-xs text-(--text-subtle)">Opening this was written to the audit log. The flagged message is highlighted.</p>
          {detail.conversation.messages.length === 0 && <p className="text-sm text-(--text-muted)">There are no messages in this chat.</p>}
          <ol className="grid gap-2">
            {detail.conversation.messages.map((message) => {
              const isReported = message.senderId === detail.reported.id;
              const highlighted = message.id === detail.messageId || message.flagged;

              return (
                <li className={cn("group rounded-lg border px-3 py-2", highlighted ? "border-(--danger-line) bg-(--danger-soft)" : "border-(--line)")} key={message.id}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={cn("font-semibold", isReported && "text-(--danger)")}>{nameOf(message.senderId)}</span>
                    <span className="flex items-center gap-1.5 text-(--text-subtle)">
                      {formatDateTime(message.createdAt)}
                      {canEdit && !message.deleted && (
                        <Button aria-label="Remove this message" className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100" onClick={() => removeMessage(message.id)} size="icon-xs" title="Remove" type="button" variant="ghost">
                          <Trash2 size={12} />
                        </Button>
                      )}
                    </span>
                  </div>
                  {message.deleted ? (
                    <p className="text-sm text-(--text-subtle) italic">Deleted</p>
                  ) : message.type === "image" && message.mediaUrl ? (
                    <a className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-(--primary-text) underline" href={message.mediaUrl} rel="noopener noreferrer" target="_blank"><ImageIcon size={14} /> Open photo{message.content ? `: ${message.content}` : ""}</a>
                  ) : (
                    <p className={cn("mt-0.5 text-sm wrap-anywhere whitespace-pre-wrap", message.type === "code" && "font-mono text-[13px]")}>{message.content}</p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <Modal description="They get it as a notification from the Skill-Verse team." onClose={() => setWarning(false)} open={warning} title={`Warn ${detail.reported.name}`}>
        <WarnForm
          name={detail.reported.name.split(" ")[0]}
          onClose={() => setWarning(false)}
          onSubmit={async (message) => {
            setWarning(false);
            await run(`${detail.reported.name} was warned.`, `/api/admin/reports/${reportId}`, { action: "warn", message });
          }}
        />
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </div>
  );
}

export function ReportsView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const [tab, setTab] = useState<Tab>("Open");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => adminFetch<AdminReport[]>(`/api/admin/reports?status=${tab.toLowerCase()}`), [tab]);
  const { data, error, loading, reload } = useAdminData(load, `/api/admin/reports?status=${tab.toLowerCase()}`);

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data ?? []).filter((row) => !search || `${row.reported.name} ${row.reporter.name} ${reasonLabel(row.reason)}`.toLowerCase().includes(search));
  }, [data, query]);

  return (
    <>
      <PageHeader actions={<ExportMenu allRows={data} columns={REPORT_COLUMNS} dataset="reports" rows={rows} title="Reports" />} description="Reports from members about people and chats. Oldest open reports come first." title="Reports" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="admin-reports" label="Report status" onChange={setTab} tabs={TABS} value={tab} />
        <span className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
          <Input aria-label="Search reports" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Member or reason" type="search" value={query} />
        </span>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading reports" rows={6} />}
        {data && rows.length === 0 && <EmptyState icon={Flag} text={tab === "Open" ? "Nothing needs review right now." : "Nothing matches this view."} title="No reports" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => (
            <li key={row.id}>
              <button className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)" onClick={() => setOpenId(row.id)} type="button">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--danger-soft) text-(--danger)">{row.conversationId ? <MessageSquareWarning size={16} /> : <Flag size={16} />}</span>
                <span className="grid min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-semibold">{row.reported.name}</strong>
                    <Badge tone="danger">{reasonLabel(row.reason)}</Badge>
                    <Badge tone={STATUS_TONES[row.status]}>{REPORT_STATUS_LABELS[row.status]}</Badge>
                    {row.reportsAgainst > 1 && <Badge tone="warning">{row.reportsAgainst} reports in total</Badge>}
                  </span>
                  <small className="truncate text-[13px] text-(--text-muted)">
                    {row.conversationId ? (row.messageId ? "About a chat message" : "About a chat") : "About the member"} · by {row.reporter.name} · {formatDateTime(row.createdAt)}
                    {row.description ? ` · “${row.description}”` : ""}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Drawer label="Report" onClose={() => setOpenId(null)} open={Boolean(openId)}>
        {openId && <ReportDetail canEdit={canEdit} key={openId} onChanged={() => void reload()} reportId={openId} />}
      </Drawer>
    </>
  );
}
