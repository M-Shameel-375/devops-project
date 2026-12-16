import type { NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

const memoryRequests = new Map<string, number[]>();

/**
 * A quick in-memory limit. It only covers one server instance, so it suits frequent actions
 * like chat messages, and is the backup when the database check is unavailable.
 */
export function allowInMemory(key: string, limit: number, windowSeconds: number) {
  const now = Date.now();
  const recent = (memoryRequests.get(key) ?? []).filter(
    (timestamp) => now - timestamp < windowSeconds * 1000,
  );

  if (recent.length >= limit) {
    memoryRequests.set(key, recent);
    return false;
  }

  recent.push(now);
  memoryRequests.set(key, recent);
  return true;
}

export async function allowAuthRequest(key: string, limit = 20, windowSeconds = 60) {
  const { data, error } = await createAdminClient().rpc("check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    console.error("Rate limit check failed.", error.message);
    return allowInMemory(key, limit, windowSeconds);
  }

  return data === true;
}

/** Vercel sets these headers itself, so visitors can't fake them there. */
export function clientAddress(request: NextRequest) {
  return (
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
