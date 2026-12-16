"use client";

import { CalendarClock, CalendarPlus, CheckCircle2, Clock3, History, Video } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { formatWhen, MEETING_STATUS_LABELS, type RoomMeeting } from "@/modules/peer-to-peer/lib/swap-room";
import { useNow } from "@/lib/use-now";
import { JOIN_EARLY_MS } from "@/shared/video-call/types";
import type { SwapRoomApi } from "../use-swap-room";
import { RoomInfo, Section, first } from "./room-shared";

function MeetingRow({ meeting, info, api }: { meeting: RoomMeeting; info: RoomInfo; api: SwapRoomApi }) {
  const now = useNow();
  const start = new Date(meeting.startsAt).getTime();
  const started = start <= now;
  // Same window as the Sessions page: the call opens a little before the start and stays open until the session ends.
  const joinable = start - now <= JOIN_EARLY_MS && now < start + meeting.minutes * 60_000;
  const tones = { proposed: "warning", confirmed: "success", completed: "neutral", declined: "danger", cancelled: "danger" } as const;

  return (
    <li className="rounded-lg bg-(--surface-2) p-2.5">
      <div className="flex items-start justify-between gap-2">
        <strong className="min-w-0 text-[13px] font-semibold wrap-anywhere">{meeting.topic}</strong>
        <Badge tone={tones[meeting.status]}>{meeting.status === "proposed" && !meeting.proposedByMe ? "Needs your reply" : MEETING_STATUS_LABELS[meeting.status]}</Badge>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-(--text-muted)"><Clock3 size={12} /> {formatWhen(meeting.startsAt)} · {meeting.minutes} min</p>
      <p className="mt-0.5 text-xs text-(--text-subtle)">{meeting.teacher === "me" ? "You teach" : `${first(info.partnerName)} teaches`}</p>
      {meeting.note && <p className="mt-1 text-xs text-(--text-muted) wrap-anywhere">{meeting.note}</p>}

      {info.open && meeting.status === "proposed" && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {meeting.proposedByMe ? (
            <Button onClick={() => void api.answerMeeting(meeting.id, "cancel")} size="xs" type="button" variant="outline">Withdraw</Button>
          ) : (
            <>
              <Button onClick={() => void api.answerMeeting(meeting.id, "accept")} size="xs" type="button">Accept</Button>
              <Button onClick={() => void api.answerMeeting(meeting.id, "decline")} size="xs" type="button" variant="outline">Decline</Button>
            </>
          )}
        </div>
      )}
      {info.open && meeting.status === "confirmed" && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {joinable ? (
            <Button asChild size="xs"><Link href={`/call/${meeting.id}`}><Video size={13} /> Join call</Link></Button>
          ) : (
            !started && <span className="inline-flex h-6 items-center gap-1 text-xs text-(--text-subtle)"><Video size={12} /> Call opens {Math.round(JOIN_EARLY_MS / 60_000)} min before</span>
          )}
          {started ? (
            <Button onClick={() => void api.answerMeeting(meeting.id, "complete")} size="xs" type="button" variant="outline"><CheckCircle2 size={13} /> Mark complete</Button>
          ) : (
            <Button onClick={() => void api.answerMeeting(meeting.id, "cancel")} size="xs" type="button" variant="ghost">Cancel</Button>
          )}
        </div>
      )}
    </li>
  );
}

export function SessionsTab({ info, api, onSchedule }: { info: RoomInfo; api: SwapRoomApi; onSchedule: () => void }) {
  const meetings = api.room?.meetings ?? [];
  const upcoming = meetings.filter((meeting) => meeting.status === "confirmed").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const waiting = meetings.filter((meeting) => meeting.status === "proposed").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = meetings.filter((meeting) => ["completed", "declined", "cancelled"].includes(meeting.status)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <div className="grid gap-3">
      <Button className="w-full" disabled={!info.open} onClick={onSchedule} type="button"><CalendarPlus size={15} /> Schedule a session</Button>

      {waiting.length > 0 && (
        <Section icon={Clock3} meta={String(waiting.length)} title="Waiting for a reply">
          <ul className="grid gap-2">{waiting.map((meeting) => <MeetingRow api={api} info={info} key={meeting.id} meeting={meeting} />)}</ul>
        </Section>
      )}

      <Section icon={CalendarClock} meta={String(upcoming.length)} title="Upcoming">
        {upcoming.length ? <ul className="grid gap-2">{upcoming.map((meeting) => <MeetingRow api={api} info={info} key={meeting.id} meeting={meeting} />)}</ul> : <p className="text-[13px] text-(--text-muted)">None yet</p>}
      </Section>

      {past.length > 0 && (
        <Section defaultOpen={false} icon={History} meta={String(past.length)} title="Past sessions">
          <ul className="grid gap-2">{past.map((meeting) => <MeetingRow api={api} info={info} key={meeting.id} meeting={meeting} />)}</ul>
        </Section>
      )}
    </div>
  );
}
