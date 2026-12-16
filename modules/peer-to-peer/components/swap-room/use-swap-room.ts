"use client";

import { useCallback, useEffect, useRef } from "react";

import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import type { Side, SwapRoomData } from "@/modules/peer-to-peer/lib/swap-room";

const RELOAD_DELAY_MS = 200;
const MEETING_STATUS = { accept: "confirmed", decline: "declined", cancel: "cancelled", complete: "completed" } as const;

export interface NewMeeting {
  teacher: Side;
  topic: string;
  startsAt: string;
  minutes: number;
  note?: string;
}

/**
 * The plan, sessions and reviews of one swap, kept live for both people.
 * A chat you've opened before shows its plan at once, and every change shows
 * straight away, then is put back if the server refuses it.
 */
export function useSwapRoom(conversationId: string, swapRequestId: string | null) {
  // Several skill swaps can share one chat; each has its own plan.
  const url = `/api/chat/${conversationId}/room${swapRequestId ? `?swap=${swapRequestId}` : ""}`;
  const load = useCallback(() => (swapRequestId ? appFetch<SwapRoomData>(url) : Promise.resolve(null)), [swapRequestId, url]);
  const { data: room, error, mutate, reload } = useApiData<SwapRoomData | null>(load, url);
  const timer = useRef<number | undefined>(undefined);

  // The other person's changes arrive over realtime; a burst of them loads once.
  useEffect(() => {
    if (!swapRequestId) return;

    const reloadSoon = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void reload(), RELOAD_DELAY_MS);
    };
    const supabase = createClient();
    const filter = `swap_request_id=eq.${swapRequestId}`;
    const channel = supabase
      .channel(`room:${swapRequestId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "swap_goals", filter }, reloadSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "swap_meetings", filter }, reloadSoon)
      .subscribe();

    return () => {
      window.clearTimeout(timer.current);
      void supabase.removeChannel(channel);
    };
  }, [swapRequestId, reload]);

  /** Applies a change on screen, sends it, and reports whether the server accepted it. */
  const change = useCallback(
    async (method: "POST" | "PATCH", body: Record<string, unknown>, apply: (current: SwapRoomData) => SwapRoomData = (current) => current) => {
      const result = await mutate((current) => current && apply(current), () => appFetch(url, { method, body }).then(() => true), { reloadAfter: true });
      return result === true;
    },
    [mutate, url],
  );

  return {
    room,
    error,
    reload,
    addGoal: (teacher: Side, title: string) =>
      change("POST", { kind: "goal", teacher, title }, (current) => ({
        ...current,
        goals: [...current.goals, { id: `local-${crypto.randomUUID()}`, teacher, title, done: false, createdAt: new Date().toISOString() }],
      })),
    toggleGoal: (goalId: string, done: boolean) =>
      change("PATCH", { kind: "goal", goalId, done }, (current) => ({ ...current, goals: current.goals.map((goal) => (goal.id === goalId ? { ...goal, done } : goal)) })),
    removeGoal: (goalId: string) =>
      change("PATCH", { kind: "goal", goalId, remove: true }, (current) => ({ ...current, goals: current.goals.filter((goal) => goal.id !== goalId) })),
    proposeMeeting: (meeting: NewMeeting) => change("POST", { kind: "meeting", ...meeting }),
    answerMeeting: (meetingId: string, action: keyof typeof MEETING_STATUS) =>
      change("PATCH", { kind: "meeting", meetingId, action }, (current) => ({
        ...current,
        meetings: current.meetings.map((meeting) => (meeting.id === meetingId ? { ...meeting, status: MEETING_STATUS[action] } : meeting)),
      })),
    saveReview: (stars: number, body: string) => change("POST", { kind: "review", stars, body }),
  };
}

export type SwapRoomApi = ReturnType<typeof useSwapRoom>;
