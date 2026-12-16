"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { ADMINISTRATOR_COLUMNS } from "@/modules/admin/lib/export-columns";
import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";

import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { ACCESS_DESCRIPTIONS, ACCESS_LABELS, type AdminAccess, type AssignableAccess } from "@/modules/admin/lib/permissions";
import { cn } from "@/lib/utils";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Modal } from "@/components/app-ui/modal";
import { Avatar, Badge, Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";

interface Administrator {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  initials: string;
  isRoot: boolean;
  access: AdminAccess;
}

type Notice = { tone: "success" | "error"; message: string } | null;

const LEVELS: AssignableAccess[] = ["viewer", "editor"];

function AccessPicker({ value, onChange, disabled }: { value: AssignableAccess; onChange: (value: AssignableAccess) => void; disabled?: boolean }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Access level">
      {LEVELS.map((level) => (
        <button
          aria-checked={value === level}
          className={cn(
            "rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid) disabled:opacity-60",
            value === level ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line-strong) hover:border-(--text-subtle)",
          )}
          disabled={disabled}
          key={level}
          onClick={() => onChange(level)}
          role="radio"
          type="button"
        >
          <strong className="block text-sm font-semibold">{ACCESS_LABELS[level]}</strong>
          <small className="mt-0.5 block text-[13px] leading-snug text-(--text-muted)">{ACCESS_DESCRIPTIONS[level]}</small>
        </button>
      ))}
    </div>
  );
}

function AddAdminModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const [email, setEmail] = useState("");
  const [access, setAccess] = useState<AssignableAccess>("viewer");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await adminFetch("/api/admin/administrators", { method: "POST", body: { email: email.trim(), access } });
      setEmail("");
      setAccess("viewer");
      onAdded();
      onClose();
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : "Unable to add this administrator.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal description="The person needs a Skill-Verse account with a verified email." onClose={onClose} open={open} title="Add an administrator">
      <form className="grid gap-4" onSubmit={handleSubmit}>
        {error && <AuthAlert message={error} tone="error" />}
        <div className="grid gap-1.5">
          <Label className="text-sm font-semibold" htmlFor="new-admin-email">Account email</Label>
          <Input id="new-admin-email" onChange={(event) => setEmail(event.target.value)} placeholder="person@example.com" required type="email" value={email} />
        </div>
        <AccessPicker onChange={setAccess} value={access} />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
          <Button disabled={saving} type="submit">
            {saving && <Spinner />}
            Add administrator
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function AdministratorsView() {
  const admin = useAdmin();
  const load = useCallback(() => adminFetch<Administrator[]>("/api/admin/administrators"), []);
  const { data, error, loading, reload } = useAdminData(load, "/api/admin/administrators");
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const canManage = admin.access === "root";

  async function changeAccess(target: Administrator, access: AssignableAccess) {
    if (target.access === access) return;

    setBusyId(target.id);
    setNotice(null);
    try {
      await adminFetch("/api/admin/administrators", { method: "PATCH", body: { userId: target.id, access } });
      setNotice({ tone: "success", message: `${target.name} is now ${ACCESS_LABELS[access]}. They need to sign in again for it to apply everywhere.` });
      await reload();
    } catch (changeError) {
      setNotice({ tone: "error", message: changeError instanceof Error ? changeError.message : "Unable to change access." });
    } finally {
      setBusyId(null);
    }
  }

  function askRemove(target: Administrator) {
    setConfirm({
      title: `Remove ${target.name}?`,
      description: "They keep their user account, but lose access to this panel.",
      confirmLabel: "Remove administrator",
      danger: true,
      reason: "required",
      onConfirm: async (reason) => {
        try {
          await adminFetch("/api/admin/administrators", { method: "DELETE", body: { userId: target.id, reason } });
          setNotice({ tone: "success", message: `${target.name} was removed.` });
          await reload();
        } catch (removeError) {
          setNotice({ tone: "error", message: removeError instanceof Error ? removeError.message : "Unable to remove this administrator." });
        }
      },
    });
  }

  return (
    <>
      <PageHeader
        actions={
          <>
            <ExportMenu columns={ADMINISTRATOR_COLUMNS} dataset="administrators" rows={data} title="Administrators" />
            {canManage && (
              <Button onClick={() => setAdding(true)} type="button">
                <Plus size={16} /> Add administrator
              </Button>
            )}
          </>
        }
        description={canManage ? "Decide who can use this panel, and what they can do." : "Only the root administrator can change this list."}
        title="Admins and access"
      />

      {notice && (
        <div className="mb-4">
          <AuthAlert message={notice.message} tone={notice.tone} />
        </div>
      )}

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading administrators" />}
        {data?.length === 0 && <EmptyState icon={ShieldCheck} text="Add someone to share the work." title="No administrators" />}

        <ul className="divide-y divide-(--line)">
          {data?.map((item) => (
            <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" key={item.id}>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar initials={item.initials} url={item.avatarUrl} />
                <span className="grid min-w-0">
                  <strong className="truncate text-sm font-semibold">
                    {item.name}
                    {item.id === admin.id && <span className="font-medium text-(--text-subtle)"> (you)</span>}
                  </strong>
                  <small className="truncate text-[13px] text-(--text-muted)">{item.email}</small>
                </span>
              </div>

              {canManage && !item.isRoot ? (
                <div className="flex items-center gap-2">
                  <Select
                    ariaLabel={`Access level for ${item.name}`}
                    className="w-28"
                    disabled={busyId === item.id}
                    onChange={(value) => void changeAccess(item, value as AssignableAccess)}
                    options={LEVELS.map((level) => ({ value: level, label: ACCESS_LABELS[level] }))}
                    size="sm"
                    value={item.access}
                  />
                  <Button aria-label={`Remove ${item.name}`} onClick={() => askRemove(item)} size="icon-sm" title="Remove" type="button" variant="ghost">
                    <Trash2 size={16} />
                  </Button>
                </div>
              ) : (
                <Badge tone={item.isRoot ? "primary" : "neutral"}>{item.isRoot ? "Root" : ACCESS_LABELS[item.access]}</Badge>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <AddAdminModal onAdded={() => void reload()} onClose={() => setAdding(false)} open={adding} />
      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
