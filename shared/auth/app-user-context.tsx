"use client";

import { createContext, useContext, type ReactNode } from "react";

import { setDataOwner } from "@/lib/api-client";
import type { AppUser } from "@/shared/auth/user-auth";

const AppUserContext = createContext<AppUser | null>(null);

export function useAppUser() {
  const value = useContext(AppUserContext);
  if (!value) throw new Error("useAppUser must be used inside AppUserProvider");
  return value;
}

export function AppUserProvider({ user, children }: { user: AppUser; children: ReactNode }) {
  // Before any page renders, so saved data from this account shows at once
  // and saved data from another account is never shown.
  if (typeof window !== "undefined") setDataOwner(user.id);
  return <AppUserContext.Provider value={user}>{children}</AppUserContext.Provider>;
}
