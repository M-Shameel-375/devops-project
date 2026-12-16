"use client";

import { ArrowLeft, Ban, CalendarClock, CheckCircle2, LogOut, Mail, ScrollText, Send, Trash2, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";

import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { AUDIT_ACTIONS, hasAccess, userActionRefusal, type AuditAction } from "@/modules/admin/lib/permissions";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Avatar, Badge, Card, CardHeader, EmptyState, ErrorNote, formatDate, formatDateTime, RowsSkeleton, SegmentedTabs, StatusBadge } from "@/components/app-ui/primitives";
import type { UserDetails } from "@/modules/admin/components/types";
import { fetchUserActivity, type ActivityRow } from "@/modules/admin/components/admin-data";
import { EmailUserDialog } from "./email-user-dialog";
import { UserTrustTab } from "./user-trust-tab";

const TABS = ["Profile", "Trust Score", "Activity", "Admin history"] as const;
type Tab = (typeof TABS)[number];

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] font-medium text-(--text-subtle)">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

function SkillList({ title, skills }: { title: string; skills: string[] }) {
  return (
    <div>
      <h3 className="text-[13px] font-semibold text-(--text-muted)">{title}</h3>
      {skills.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <li key={skill}>
              <Badge>{skill}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-(--text-subtle)">None added yet</p>
      )}
    </div>
  );
}

function ProfileTab({ user }: { user: UserDetails }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader title="Account" />
        <dl className="grid grid-cols-2 gap-4 p-5">
          <Fact label="Email">{user.email || "None"}</Fact>
          <Fact label="Username">{user.username ?? "Not set"}</Fact>
          <Fact label="Email status">{user.verified ? "Verified" : "Not verified"}</Fact>
          <Fact label="Signs in with">{user.providers.length ? user.providers.join(", ") : "Unknown"}</Fact>
          <Fact label="Joined">{formatDate(user.joinedAt)}</Fact>
          <Fact label="Last sign-in">{user.lastSignInAt ? formatDateTime(user.lastSignInAt) : "Never"}</Fact>
        </dl>
      </Card>

      <Card>
        <CardHeader title="On the platform" />
        <dl className="grid grid-cols-3 gap-4 p-5">
          <Fact label="Trust score">{user.trust}</Fact>
          <Fact label="Skill listings">{user.counts.offers}</Fact>
          <Fact label="Active swaps">{user.counts.sessions}</Fact>
        </dl>
        <div className="grid gap-4 border-t border-(--line) p-5 sm:grid-cols-2">
          <SkillList skills={user.skills.teach} title="Can teach" />
          <SkillList skills={user.skills.learn} title="Wants to learn" />
        </div>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader title="About" />
        <p className="p-5 text-sm leading-relaxed text-(--text-muted)">{user.bio || "This user hasn't written a bio yet."}</p>
      </Card>
    </div>
  );
}

function ActivityTab({ userId }: { userId: string }) {
  const load = useCallback(() => fetchUserActivity(userId), [userId]);
  const { data, loading } = useAdminData<ActivityRow[]>(load);

  return (
    <>
      <Card>
        <CardHeader description="What this user has done on Skill-Verse" title="Activity" />
        {loading && !data && <RowsSkeleton label="Loading activity" />}
        {data && (
          <ul className="divide-y divide-(--line)">
            {data.map((row) => (
              <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3" key={row.id}>
                <span className="min-w-0">
                  <strong className="block text-sm font-semibold">{row.event}</strong>
                  <small className="text-[13px] text-(--text-muted)">{row.detail}</small>
                </span>
                <small className="text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</small>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function HistoryTab({ rows }: { rows: UserDetails["history"] }) {
  return (
    <Card>
      <CardHeader description="Actions administrators have taken on this account" title="Admin history" />
      {rows.length === 0 ? (
        <EmptyState icon={ScrollText} text="No administrator has changed this account." title="Nothing yet" />
      ) : (
        <ul className="divide-y divide-(--line)">
          {rows.map((row) => (
            <li className="px-5 py-3" key={row.id}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <strong className="text-sm font-semibold">{AUDIT_ACTIONS[row.action as AuditAction]?.label ?? row.action}</strong>
                <small className="text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</small>
              </div>
              <p className="mt-0.5 text-[13px] text-(--text-muted)">By {row.actor}</p>
              {row.reason && <p className="mt-1 text-[13px] text-(--text-muted)">Reason: {row.reason}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function UserDetailView({ userId }: { userId: string }) {
  const admin = useAdmin();
  const router = useRouter();
  const load = useCallback(() => adminFetch<UserDetails>(`/api/admin/users/${userId}`), [userId]);
  const { data: user, error, loading, reload } = useAdminData(load, `/api/admin/users/${userId}`);
  const [tab, setTab] = useState<Tab>("Profile");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [emailing, setEmailing] = useState(false);

  const refusal = user
    ? userActionRefusal({
        actorId: admin.id,
        actorAccess: admin.access,
        targetId: user.id,
        targetIsAdmin: user.role === "Admin",
        targetIsRoot: user.isRoot,
      })
    : null;

  async function run(action: () => Promise<{ warning?: string }>, done: string, after?: () => void) {
    try {
      const result = await action();
      setNotice({ tone: "success", message: result.warning ? `${done} ${result.warning}` : done });
      after?.();
    } catch (actionError) {
      setNotice({ tone: "error", message: actionError instanceof Error ? actionError.message : "That didn't work. Please try again." });
    }
  }

  function askStatus(target: UserDetails) {
    const suspending = target.status !== "Suspended";

    setConfirm({
      title: suspending ? `Suspend ${target.name}?` : `Reinstate ${target.name}?`,
      description: suspending ? "They will be signed out everywhere and won't be able to sign in. They'll get an email saying so (your reason stays private)." : "They will be able to sign in again, and get an email saying so.",
      confirmLabel: suspending ? "Suspend account" : "Reinstate account",
      danger: suspending,
      reason: "required",
      onConfirm: (reason) =>
        run(
          () => adminFetch("/api/admin/users/status", { method: "PATCH", body: { userId: target.id, status: suspending ? "Suspended" : "Active", reason } }),
          suspending ? "Account suspended." : "Account reinstated.",
          () => void reload(),
        ),
    });
  }

  function askEndSessions(target: UserDetails) {
    setConfirm({
      title: `End ${target.name}'s sessions?`,
      description: "They will be signed out on every device, and can sign in again.",
      confirmLabel: "End sessions",
      reason: "optional",
      onConfirm: (reason) =>
        run(() => adminFetch("/api/admin/users/reset-sessions", { method: "POST", body: { userId: target.id, reason } }), "All sessions ended.", () => void reload()),
    });
  }

  function askDelete(target: UserDetails) {
    setConfirm({
      title: `Delete ${target.name}?`,
      description: "This permanently removes the account and can't be undone.",
      confirmLabel: "Delete account",
      danger: true,
      reason: "required",
      onConfirm: (reason) =>
        run(() => adminFetch(`/api/admin/users/${target.id}`, { method: "DELETE", body: { reason } }), "Account deleted.", () => router.push("/admin/users")),
    });
  }

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href="/admin/users">
        <ArrowLeft size={15} /> All users
      </Link>

      {error && <ErrorNote message={error} />}
      {loading && !user && (
        <Card>
          <RowsSkeleton label="Loading user" rows={6} />
        </Card>
      )}

      {user && (
        <>
          <Card className="mb-4 flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar initials={user.initials} size="lg" url={user.avatarUrl} />
              <div className="min-w-0">
                <h1 className="font-heading text-xl font-semibold tracking-[-0.01em] wrap-anywhere">{user.name}</h1>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-(--text-muted)">
                  <Mail className="shrink-0" size={14} />
                  <span className="wrap-anywhere">{user.email}</span>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={user.status} />
                  {user.role === "Admin" && <Badge tone="primary">Admin</Badge>}
                  {user.verified ? (
                    <Badge tone="info">
                      <CheckCircle2 size={12} /> Verified
                    </Badge>
                  ) : (
                    <Badge tone="warning">Unverified</Badge>
                  )}
                  <Badge>
                    <CalendarClock size={12} /> {user.lastSignInAt ? `Seen ${formatDate(user.lastSignInAt)}` : "Never signed in"}
                  </Badge>
                </div>
              </div>
            </div>

            {hasAccess(admin.access, "editor") && (
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => setEmailing(true)} type="button" variant="outline">
                  <Send size={16} /> Email
                </Button>
                <Button disabled={Boolean(refusal)} onClick={() => askEndSessions(user)} title={refusal ?? undefined} type="button" variant="outline">
                  <LogOut size={16} /> End sessions
                </Button>
                <Button disabled={Boolean(refusal)} onClick={() => askStatus(user)} title={refusal ?? undefined} type="button" variant="outline">
                  {user.status === "Suspended" ? <UserCheck size={16} /> : <Ban size={16} />}
                  {user.status === "Suspended" ? "Reinstate" : "Suspend"}
                </Button>
                <Button disabled={Boolean(refusal)} onClick={() => askDelete(user)} title={refusal ?? undefined} type="button" variant="destructive">
                  <Trash2 size={16} /> Delete
                </Button>
              </div>
            )}
          </Card>

          {notice && (
            <div className="mb-4">
              <AuthAlert message={notice.message} tone={notice.tone} />
            </div>
          )}

          <div className="mb-4">
            <SegmentedTabs id="user-detail" label="User details" onChange={setTab} tabs={TABS} value={tab} />
          </div>

          <div className="animate-in duration-200 fade-in" key={tab}>
            {tab === "Profile" && <ProfileTab user={user} />}
            {tab === "Trust Score" && <UserTrustTab canEdit={hasAccess(admin.access, "editor")} refusal={refusal} userId={user.id} />}
            {tab === "Activity" && <ActivityTab userId={user.id} />}
            {tab === "Admin history" && <HistoryTab rows={user.history} />}
          </div>
        </>
      )}

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
      {user && (
        <EmailUserDialog
          name={user.name}
          onClose={() => setEmailing(false)}
          onSent={() => {
            setEmailing(false);
            setNotice({ tone: "success", message: `Email sent to ${user.email}.` });
            void reload();
          }}
          open={emailing}
          status={user.status}
          userId={user.id}
        />
      )}
    </>
  );
}
