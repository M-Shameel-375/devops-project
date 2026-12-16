"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

interface Entry {
  userId: string;
  device: string;
  inCall: boolean;
}

/**
 * Who is in this call right now, per device, over Supabase Realtime presence.
 * It lets the call screen spot the same account on a second device, so only one of them is
 * in the call, and show whether the partner is already there.
 * The channel name is the private room name, which only the two people of the swap get.
 */
export function useCallPresence({ room, userId, inCall, onReplaced }: { room: string | null; userId: string; inCall: boolean; onReplaced: () => void }) {
  const [device] = useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`));
  const [entries, setEntries] = useState<Entry[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribed = useRef(false);
  const inCallRef = useRef(inCall);
  const replacedRef = useRef(onReplaced);

  useEffect(() => {
    replacedRef.current = onReplaced;
  }, [onReplaced]);

  useEffect(() => {
    if (!room) return;
    const supabase = createClient();
    const channel = supabase.channel(`call:${room}`, { config: { presence: { key: device }, broadcast: { self: false } } });

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<Entry>();
      setEntries(Object.values(state).flat().map(({ userId: id, device: from, inCall: active }) => ({ userId: id, device: from, inCall: active })));
    });
    // The same person joined from another device and chose to continue there.
    channel.on("broadcast", { event: "take-over" }, ({ payload }) => {
      const from = payload as { userId?: string; device?: string };
      if (from.userId === userId && from.device !== device && inCallRef.current) replacedRef.current();
    });
    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      subscribed.current = true;
      void channel.track({ userId, device, inCall: inCallRef.current });
    });
    channelRef.current = channel;

    return () => {
      subscribed.current = false;
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [room, userId, device]);

  useEffect(() => {
    inCallRef.current = inCall;
    if (subscribed.current) void channelRef.current?.track({ userId, device, inCall });
  }, [inCall, userId, device]);

  /** Moves the call to this device: the other one leaves. */
  const takeOver = useCallback(() => {
    void channelRef.current?.send({ type: "broadcast", event: "take-over", payload: { userId, device } });
  }, [userId, device]);

  return {
    /** This account is already in the call on another device. */
    otherDevice: entries.some((entry) => entry.userId === userId && entry.device !== device && entry.inCall),
    /** The partner has the call open right now. */
    partnerHere: entries.some((entry) => entry.userId !== userId && entry.inCall),
    takeOver,
  };
}
