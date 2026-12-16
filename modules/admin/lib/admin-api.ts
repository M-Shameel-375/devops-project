"use client";

import { createApiFetch, refreshData, useApiData } from "@/lib/api-client";

export const adminFetch = createApiFetch("/admin");
export const refreshAdminData = refreshData;
export const useAdminData = useApiData;
