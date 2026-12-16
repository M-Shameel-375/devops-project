"use client";

import { ExportMenu } from "@/modules/admin/components/shell/export-menu";
import { USER_COLUMNS } from "@/modules/admin/lib/export-columns";
import { ChevronLeft, ChevronRight, Eye, Search, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/modules/admin/lib/admin-api";
import { Avatar, Badge, Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton, StatusBadge } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { UserQuickView } from "./user-quick-view";
import type { User } from "@/modules/admin/components/types";

const PAGE_SIZE = 10;

export function UsersView() {
  const load = useCallback(() => adminFetch<User[]>("/api/admin/users"), []);
  const { data, error, loading } = useAdminData(load, "/api/admin/users");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [role, setRole] = useState("All");
  const [verified, setVerified] = useState("All");
  const [page, setPage] = useState(1);
  const [quickView, setQuickView] = useState<User | null>(null);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return (data ?? []).filter(
      (user) =>
        (!search || user.name.toLowerCase().includes(search) || user.email.toLowerCase().includes(search)) &&
        (status === "All" || user.status === status) &&
        (role === "All" || user.role === role) &&
        (verified === "All" || user.verified === (verified === "Verified")),
    );
  }, [data, query, status, role, verified]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <PageHeader
        actions={
          <ExportMenu allRows={data} columns={USER_COLUMNS} dataset="users" rows={data ? filtered : null} title="Users" />
        }
        description={data ? `${data.length} accounts on Skill-Verse.` : "Every account on Skill-Verse."}
        title="Users"
      />

      <Card>
        <div className="grid grid-cols-3 gap-3 border-b border-(--line) p-4 md:grid-cols-[minmax(0,1fr)_repeat(3,9rem)] md:items-end">
          <label className="col-span-3 grid gap-1 text-[13px] font-semibold text-(--text-muted) md:col-span-1">
            Search
            <span className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <Input
                className="h-10 pl-9 font-normal"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Name or email"
                type="search"
                value={query}
              />
            </span>
          </label>
          <Select label="Status" onChange={(value) => { setStatus(value); setPage(1); }} options={["All", "Active", "Suspended"]} value={status} />
          <Select label="Role" onChange={(value) => { setRole(value); setPage(1); }} options={["All", "User", "Admin"]} value={role} />
          <Select label="Email" onChange={(value) => { setVerified(value); setPage(1); }} options={["All", "Verified", "Unverified"]} value={verified} />
        </div>

        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading users" rows={8} />}

        {data && filtered.length === 0 && <EmptyState icon={Users} text="Try a different search or clear the filters." title="No users found" />}

        {visible.length > 0 && (
          <>
            {/* Cards on phones */}
            <ul className="divide-y divide-(--line) md:hidden">
              {visible.map((user) => (
                <li className="flex items-center gap-2 pr-3 transition-colors duration-150 hover:bg-(--surface-2)" key={user.id}>
                  <button className="flex min-w-0 flex-1 items-center gap-3 p-4 pr-1 text-left" onClick={() => setQuickView(user)} type="button">
                    <Avatar initials={user.initials} url={user.avatarUrl} />
                    <span className="grid min-w-0 flex-1">
                      <strong className="truncate text-sm font-semibold">{user.name}</strong>
                      <small className="truncate text-[13px] text-(--text-muted)">{user.email}</small>
                    </span>
                    <StatusBadge status={user.status} />
                  </button>
                  <Button asChild size="icon-sm" variant="ghost">
                    <Link aria-label={`View ${user.name}`} href={`/admin/users/${user.id}`}>
                      <Eye size={16} />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>

            {/* Table from tablet up */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[46rem] text-left text-sm">
                <thead className="border-b border-(--line) text-xs font-semibold text-(--text-muted)">
                  <tr>
                    <th className="px-4 py-3 font-semibold" scope="col">User</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Role</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Status</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Profile</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Trust</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Joined</th>
                    <th className="px-3 py-3 font-semibold" scope="col">Last sign-in</th>
                    <th className="px-4 py-3 font-semibold" scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--line)">
                  {visible.map((user) => (
                    <tr
                      className="cursor-pointer transition-colors duration-150 hover:bg-(--surface-2)"
                      key={user.id}
                      onClick={() => setQuickView(user)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar initials={user.initials} url={user.avatarUrl} />
                          <span className="grid min-w-0">
                            <button className="truncate text-left font-semibold hover:underline" type="button">
                              {user.name}
                            </button>
                            <small className="truncate text-[13px] text-(--text-muted)">{user.email}</small>
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">{user.role === "Admin" ? <Badge tone="primary">Admin</Badge> : <span className="text-(--text-muted)">User</span>}</td>
                      <td className="px-3 py-3"><StatusBadge status={user.status} /></td>
                      <td className="px-3 py-3 text-(--text-muted) tabular-nums">{user.profileCompletion}%</td>
                      <td className="px-3 py-3 text-(--text-muted) tabular-nums">{user.trust}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-(--text-muted)">{user.joined}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-(--text-muted)">{user.activity}</td>
                      <td className="px-4 py-3 text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/admin/users/${user.id}`} onClick={(event) => event.stopPropagation()}>
                            <Eye size={14} /> View
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <footer className="flex items-center justify-between gap-3 border-t border-(--line) px-4 py-3 text-[13px] text-(--text-muted)">
              <span>
                {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <span className="flex items-center gap-1">
                <Button aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} size="icon-sm" type="button" variant="outline">
                  <ChevronLeft size={16} />
                </Button>
                <span className="px-2 tabular-nums">{currentPage} / {pages}</span>
                <Button aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} size="icon-sm" type="button" variant="outline">
                  <ChevronRight size={16} />
                </Button>
              </span>
            </footer>
          </>
        )}
      </Card>

      <UserQuickView onClose={() => setQuickView(null)} user={quickView} />
    </>
  );
}
