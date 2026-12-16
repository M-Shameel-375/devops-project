"use client";

import { useEffect, useState } from "react";

import { JOIN_EARLY_MS, type SessionItem, type SessionStatus } from "@/shared/video-call/types";

export const TABS = ["Upcoming", "Needs reply", "Past", "Cancelled"] as const;

export type Tab = (typeof TABS)[number];

export const STATUS: Record<SessionStatus | "missed", { label: string; tone: "success" | "warning" | "neutral" | "danger" | "info" }> = {
  confirmed: { label: "Confirmed", tone: "success" },
  proposed: { label: "Waiting for reply", tone: "warning" },
  completed: { label: "Completed", tone: "info" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  declined: { label: "Declined", tone: "neutral" },
  missed: { label: "Not marked complete", tone: "neutral" },
};

export const startOf = (session: SessionItem) => Date.parse(session.startsAt);

export const endOf = (session: SessionItem) => startOf(session) + session.minutes * 60_000;

export const first = (name: string) => name.split(" ")[0];

export const timeText = (value: string | number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));

export const dayKey = (time: number) => new Date(time).toDateString();

export const lengthText = (minutes: number) => (minutes < 60 ? `${minutes} min` : minutes % 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes / 60} hr`);

/** The plan of the swap this session belongs to (two people can run several in one chat). */
export const roomUrl = (session: Pick<SessionItem, "conversationId" | "swapRequestId">) => `/api/chat/${session.conversationId}/room?swap=${session.swapRequestId}`;

/** A past session that was confirmed but never marked complete. */
export const statusOf = (session: SessionItem, now: number) => (session.status === "confirmed" && now >= endOf(session) ? "missed" : session.status);

export function dayHeading(time: number, now: number) {
  if (dayKey(time) === dayKey(now)) return "Today";
  if (dayKey(time) === dayKey(now + 86_400_000)) return "Tomorrow";
  if (dayKey(time) === dayKey(now - 86_400_000)) return "Yesterday";
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date(time));
}

export function countdown(ms: number) {
  if (ms <= 0) return "Now";
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1000);
  if (minutes >= 60 * 24) return `in ${Math.floor(minutes / 1440)} ${Math.floor(minutes / 1440) === 1 ? "day" : "days"}`;
  if (minutes >= 60) return `in ${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
  return `in ${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** A calendar file for the session, so it can be added to Google, Outlook or Apple Calendar. */
export function downloadIcs(session: SessionItem) {
  const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skill-Verse//Sessions//EN",
    "BEGIN:VEVENT",
    `UID:${session.id}@skill-verse.tech`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(startOf(session))}`,
    `DTEND:${stamp(endOf(session))}`,
    `SUMMARY:${session.topic} with ${session.partner.name}`,
    `DESCRIPTION:Skill-Verse swap session. Join from ${window.location.origin}/call/${session.id}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), { href: url, download: `${session.topic.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics` }).click();
  URL.revokeObjectURL(url);
}

export function useTicking(everyMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

export const canJoin = (session: SessionItem, now: number) => session.open && session.status === "confirmed" && startOf(session) - now <= JOIN_EARLY_MS && now < endOf(session);
