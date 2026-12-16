/** Loaders for the admin pages that read activity and notifications. */

import { adminFetch } from "@/modules/admin/lib/admin-api";
import type { AdminNotification } from "@/modules/admin/lib/api-types";

export interface ActivityRow {
  id: string;
  user: string;
  email: string;
  event: string;
  detail: string;
  category: "Account" | "Skills" | "Swaps" | "Security";
  createdAt: string;
}

export async function fetchUserActivity(userId: string): Promise<ActivityRow[]> {
  return adminFetch<ActivityRow[]>(`/api/admin/users/${userId}/activity`);
}

export async function fetchAllActivity(): Promise<ActivityRow[]> {
  return adminFetch<ActivityRow[]>("/api/admin/activity");
}

export async function fetchNotifications(): Promise<AdminNotification[]> {
  return adminFetch<AdminNotification[]>("/api/admin/notifications");
}
