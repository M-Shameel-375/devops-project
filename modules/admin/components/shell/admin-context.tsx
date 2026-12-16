"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { AdminProfile } from "@/modules/admin/server/admin-auth";

const AdminContext = createContext<AdminProfile | null>(null);

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used inside AdminProvider");
  return value;
}

export function AdminProvider({ profile, children }: { profile: AdminProfile; children: ReactNode }) {
  return <AdminContext.Provider value={profile}>{children}</AdminContext.Provider>;
}
