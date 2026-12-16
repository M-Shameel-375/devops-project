"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { CATEGORY_COLUMNS, SKILL_COLUMNS } from "@/modules/admin/lib/export-columns";
import { FolderTree, Library, Pencil, Plus, Power, Search } from "lucide-react";
import { useCallback, useMemo, useState, type FormEvent } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Modal } from "@/components/app-ui/modal";
import { Badge, Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import type { AdminCatalog, CatalogCategory, CatalogSkill } from "@/modules/admin/lib/moderation";
import { hasAccess } from "@/modules/admin/lib/permissions";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";

const TABS = ["Skills", "Categories"] as const;
type Tab = (typeof TABS)[number];
type Notice = { tone: "success" | "error"; message: string } | null;

type Editing =
  | { kind: "skill"; item: CatalogSkill | null }
  | { kind: "category"; item: CatalogCategory | null };

const fieldLabel = "grid gap-1 text-[13px] font-semibold text-(--text-muted)";

function EditForm({ editing, categories, onClose, onSaved }: { editing: Editing; categories: CatalogCategory[]; onClose: () => void; onSaved: (message: string) => void }) {
  const isSkill = editing.kind === "skill";
  const [name, setName] = useState(editing.item?.name ?? "");
  const [description, setDescription] = useState(editing.item?.description ?? "");
  const [categoryId, setCategoryId] = useState(isSkill ? (editing.item?.categoryId ?? categories.find((item) => item.isActive)?.id ?? "") : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const body = { name: name.trim(), description: description.trim(), ...(isSkill && { categoryId }) };
      const result = editing.item
        ? await adminFetch<{ warning?: string }>(`/api/admin/catalog/${isSkill ? "skills" : "categories"}/${editing.item.id}`, { method: "PATCH", body })
        : await adminFetch<{ warning?: string }>("/api/admin/catalog", { method: "POST", body: { kind: editing.kind, ...body } });
      onSaved(`${name.trim()} was ${editing.item ? "updated" : "added"}.${result.warning ? ` ${result.warning}` : ""}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "That didn't work.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      {error && <AuthAlert message={error} tone="error" />}
      <label className={fieldLabel}>
        Name
        <Input autoFocus className="h-10 font-normal text-(--text)" maxLength={60} minLength={2} onChange={(event) => setName(event.target.value)} required value={name} />
      </label>
      {isSkill && (
        <Select
          label="Category"
          onChange={setCategoryId}
          options={categories.filter((item) => item.isActive || item.id === categoryId).map((item) => ({ value: item.id, label: item.name }))}
          value={categoryId}
        />
      )}
      <label className={fieldLabel}>
        Description (optional)
        <textarea className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal text-(--text) transition duration-150 outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={300} onChange={(event) => setDescription(event.target.value)} rows={3} value={description} />
      </label>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving || (isSkill && !categoryId)} type="submit">{saving ? "Saving" : editing.item ? "Save changes" : "Add"}</Button>
      </div>
    </form>
  );
}

export function CatalogView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const [tab, setTab] = useState<Tab>("Skills");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(() => adminFetch<AdminCatalog>("/api/admin/catalog"), []);
  const { data, error, loading, reload } = useAdminData(load, "/api/admin/catalog");

  const skills = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data?.skills ?? []).filter(
      (skill) =>
        (!search || `${skill.name} ${skill.category}`.toLowerCase().includes(search)) &&
        (category === "all" || skill.categoryId === category) &&
        (status === "all" || (status === "on") === skill.isActive),
    );
  }, [data, query, category, status]);

  const categories = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data?.categories ?? []).filter((item) => !search || item.name.toLowerCase().includes(search));
  }, [data, query]);

  function toggle(kind: "skill" | "category", item: CatalogSkill | CatalogCategory) {
    const turningOff = item.isActive;
    const usage = kind === "skill" ? (item as CatalogSkill).offers + (item as CatalogSkill).requests : (item as CatalogCategory).skillCount;

    setConfirm({
      title: `${turningOff ? "Switch off" : "Switch on"} ${item.name}?`,
      description: turningOff
        ? kind === "skill"
          ? `Members can't choose it for new posts. ${usage ? `The ${usage} live post${usage === 1 ? "" : "s"} using it stay up.` : "No live posts use it."}`
          : "Members can't add new skills to it. Its existing skills stay as they are."
        : "Members can choose it again.",
      confirmLabel: turningOff ? "Switch off" : "Switch on",
      danger: turningOff,
      onConfirm: async () => {
        try {
          const result = await adminFetch<{ warning?: string }>(`/api/admin/catalog/${kind === "skill" ? "skills" : "categories"}/${item.id}`, { method: "PATCH", body: { isActive: !turningOff } });
          setNotice({ tone: "success", message: `${item.name} was switched ${turningOff ? "off" : "on"}.${result.warning ? ` ${result.warning}` : ""}` });
        } catch (toggleError) {
          setNotice({ tone: "error", message: toggleError instanceof Error ? toggleError.message : "That didn't work." });
        }
        await reload();
      },
    });
  }

  const totals = useMemo(() => {
    const list = data?.skills ?? [];
    return { skills: list.length, unused: list.filter((skill) => skill.isActive && skill.offers + skill.requests === 0).length, off: list.filter((skill) => !skill.isActive).length };
  }, [data]);

  return (
    <>
      <PageHeader
        actions={
          <>
            {tab === "Skills" ? (
              <ExportMenu allRows={data?.skills} columns={SKILL_COLUMNS} dataset="skill-catalog" rows={skills} title="Skill catalog" />
            ) : (
              <ExportMenu allRows={data?.categories} columns={CATEGORY_COLUMNS} dataset="skill-categories" rows={categories} title="Skill categories" />
            )}
            {canEdit && (
              <Button onClick={() => setEditing(tab === "Skills" ? { kind: "skill", item: null } : { kind: "category", item: null })} type="button">
                <Plus size={15} /> {tab === "Skills" ? "Add skill" : "Add category"}
              </Button>
            )}
          </>
        }
        description="The skills members can choose when they create a post. New skills members add appear here too."
        title="Skill catalog"
      />

      {notice && <div className="mb-4"><AuthAlert message={notice.message} tone={notice.tone} /></div>}

      {data && (
        <p className="mb-4 text-[13px] text-(--text-muted)">
          {totals.skills} skills in {data.categories.length} categories · {totals.unused} not used by any live post · {totals.off} switched off
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="admin-catalog" label="Catalog section" onChange={setTab} tabs={TABS} value={tab} />
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <span className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
            <Input aria-label="Search the catalog" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder={tab === "Skills" ? "Skill or category" : "Category"} type="search" value={query} />
          </span>
          {tab === "Skills" && (
            <>
              <Select ariaLabel="Category" className="w-44" onChange={setCategory} options={[{ value: "all", label: "All categories" }, ...(data?.categories ?? []).map((item) => ({ value: item.id, label: item.name }))]} value={category} />
              <Select ariaLabel="Status" className="w-32" onChange={setStatus} options={[{ value: "all", label: "Any status" }, { value: "on", label: "On" }, { value: "off", label: "Off" }]} value={status} />
            </>
          )}
        </div>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading the catalog" rows={6} />}

        {tab === "Skills" && data && (
          <>
            {skills.length === 0 && <EmptyState icon={Library} text="Nothing matches these filters." title="No skills" />}
            <ul className="divide-y divide-(--line)">
              {skills.map((skill) => (
                <li className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-(--surface-2)" key={skill.id}>
                  <span className="grid min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-semibold">{skill.name}</strong>
                      {!skill.isActive && <Badge>Off</Badge>}
                    </span>
                    <small className="text-[13px] text-(--text-muted)">{skill.category || "No category"}{skill.description ? ` · ${skill.description}` : ""}</small>
                  </span>
                  <span className="flex gap-1.5 text-xs">
                    <Badge tone={skill.offers ? "primary" : "neutral"}>{skill.offers} offering</Badge>
                    <Badge tone={skill.requests ? "info" : "neutral"}>{skill.requests} learning</Badge>
                  </span>
                  {canEdit && (
                    <span className="flex gap-1">
                      <Button aria-label={`Edit ${skill.name}`} onClick={() => setEditing({ kind: "skill", item: skill })} size="icon-sm" title="Edit" type="button" variant="ghost"><Pencil size={15} /></Button>
                      <Button aria-label={`${skill.isActive ? "Switch off" : "Switch on"} ${skill.name}`} onClick={() => toggle("skill", skill)} size="icon-sm" title={skill.isActive ? "Switch off" : "Switch on"} type="button" variant="ghost"><Power className={skill.isActive ? "text-(--success)" : "text-(--text-subtle)"} size={15} /></Button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}

        {tab === "Categories" && data && (
          <>
            {categories.length === 0 && <EmptyState icon={FolderTree} text="Nothing matches this search." title="No categories" />}
            <ul className="divide-y divide-(--line)">
              {categories.map((item) => (
                <li className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-(--surface-2)" key={item.id}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><FolderTree size={16} /></span>
                  <span className="grid min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-semibold">{item.name}</strong>
                      {!item.isActive && <Badge>Off</Badge>}
                    </span>
                    <small className="text-[13px] text-(--text-muted)">{item.skillCount} skill{item.skillCount === 1 ? "" : "s"}{item.description ? ` · ${item.description}` : ""}</small>
                  </span>
                  {canEdit && (
                    <span className="flex gap-1">
                      <Button aria-label={`Edit ${item.name}`} onClick={() => setEditing({ kind: "category", item })} size="icon-sm" title="Edit" type="button" variant="ghost"><Pencil size={15} /></Button>
                      <Button aria-label={`${item.isActive ? "Switch off" : "Switch on"} ${item.name}`} onClick={() => toggle("category", item)} size="icon-sm" title={item.isActive ? "Switch off" : "Switch on"} type="button" variant="ghost"><Power className={item.isActive ? "text-(--success)" : "text-(--text-subtle)"} size={15} /></Button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Modal
        onClose={() => setEditing(null)}
        open={Boolean(editing)}
        title={editing ? `${editing.item ? "Edit" : "Add"} ${editing.kind === "skill" ? "skill" : "category"}` : ""}
      >
        {editing && (
          <EditForm
            categories={data?.categories ?? []}
            editing={editing}
            key={`${editing.kind}-${editing.item?.id ?? "new"}`}
            onClose={() => setEditing(null)}
            onSaved={(message) => {
              setEditing(null);
              setNotice({ tone: "success", message });
              void reload();
            }}
          />
        )}
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
