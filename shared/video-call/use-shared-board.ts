"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

export type BoardTool = "pen" | "marker" | "eraser";

/**
 * One line on the board. Points are stored as a share of the board's width (x and y alike),
 * so a drawing keeps its shape on a phone and on a laptop.
 */
export interface BoardStroke {
  id: string;
  author: string;
  tool: BoardTool;
  color: string;
  size: number;
  points: { x: number; y: number }[];
}

const LIVE_EVERY_MS = 60;
const MAX_POINTS = 1500;

/**
 * The whiteboard both people share, sent over Supabase Realtime.
 * Lines appear on the other screen while they're being drawn. Someone who opens the board
 * later asks for what's there already, and the other side sends it.
 * Nothing is stored: the board lasts for this call.
 */
export function useSharedBoard({ room, userId, onPartnerOpened }: { room: string; userId: string; onPartnerOpened: () => void }) {
  const strokes = useRef<BoardStroke[]>([]);
  const [info, setInfo] = useState({ version: 0, count: 0, mine: false });
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastSent = useRef(0);
  const openedRef = useRef(onPartnerOpened);

  useEffect(() => {
    openedRef.current = onPartnerOpened;
  }, [onPartnerOpened]);

  const bump = useCallback(
    () => setInfo((current) => ({ version: current.version + 1, count: strokes.current.length, mine: strokes.current.some((item) => item.author === userId) })),
    [userId],
  );

  const upsert = useCallback((stroke: BoardStroke) => {
    const index = strokes.current.findIndex((item) => item.id === stroke.id);
    if (index === -1) strokes.current.push(stroke);
    else strokes.current[index] = stroke;
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`board:${room}`, { config: { broadcast: { self: false } } });
    channel
      .on("broadcast", { event: "stroke" }, ({ payload }) => {
        upsert(payload as BoardStroke);
        bump();
      })
      .on("broadcast", { event: "remove" }, ({ payload }) => {
        strokes.current = strokes.current.filter((item) => item.id !== (payload as { id: string }).id);
        bump();
      })
      .on("broadcast", { event: "clear" }, () => {
        strokes.current = [];
        bump();
      })
      .on("broadcast", { event: "hello" }, ({ payload }) => {
        if ((payload as { opened?: boolean }).opened) openedRef.current();
        // Someone just opened the board: send them what's on it.
        if (strokes.current.length) void channel.send({ type: "broadcast", event: "snapshot", payload: { strokes: strokes.current } });
      })
      .on("broadcast", { event: "snapshot" }, ({ payload }) => {
        for (const stroke of (payload as { strokes: BoardStroke[] }).strokes ?? []) upsert(stroke);
        bump();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.send({ type: "broadcast", event: "hello", payload: { opened: false } });
      });
    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [room, upsert, bump]);

  const send = (event: string, payload: Record<string, unknown>) => void channelRef.current?.send({ type: "broadcast", event, payload });

  return {
    strokes,
    version: info.version,
    /** How many lines are on the board, and whether any are yours. */
    count: info.count,
    hasMine: info.mine,
    /** Draws a line, or adds to one in progress. The finished line is always sent. */
    draw(stroke: Omit<BoardStroke, "author">, done: boolean) {
      const full = { ...stroke, author: userId, points: stroke.points.slice(0, MAX_POINTS) };
      upsert(full);
      const now = Date.now();
      if (done || now - lastSent.current > LIVE_EVERY_MS) {
        lastSent.current = now;
        send("stroke", { ...full });
      }
      if (done) bump();
    },
    /** Takes back your own last line. */
    undo() {
      const mine = [...strokes.current].reverse().find((item) => item.author === userId);
      if (!mine) return;
      strokes.current = strokes.current.filter((item) => item.id !== mine.id);
      send("remove", { id: mine.id });
      bump();
    },
    clear() {
      strokes.current = [];
      send("clear", {});
      bump();
    },
    /** Tells the partner the board is open, so they can open it too. */
    announceOpen() {
      send("hello", { opened: true });
    },
  };
}

export type SharedBoard = ReturnType<typeof useSharedBoard>;
