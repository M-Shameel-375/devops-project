"use client";

import {
  AlertTriangle,
  Expand,
  Hand,
  Keyboard,
  LayoutGrid,
  Loader2,
  Mic,
  MicOff,
  Minimize,
  MonitorUp,
  MonitorX,
  MoreVertical,
  PenLine,
  PhoneOff,
  RefreshCw,
  Settings2,
  SmilePlus,
  UserRound,
  Video,
  VideoOff,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { useAppUser } from "@/shared/auth/app-user-context";
import { clearActiveCall, saveActiveCall } from "./active-call";
import { CallButton, formatClock } from "./call-parts";
import { CallDeviceSettings, clockTime, LEAVE_FALLBACK_MS, MenuItem, PANELS, Popover, REACTIONS, SHORTCUTS, useClock, type CallPanel } from "./call-room-controls";
import { CallAgendaPanel, CallChatPanel, CallNotesPanel, CallPeoplePanel, type CallPerson } from "./call-side-panels";
import { CallWhiteboard } from "./call-whiteboard";
import type { CallSetup, SessionGoal } from "./types";
import { useCallShortcuts } from "./use-call-shortcuts";
import { useJitsi, type ChatLine } from "./use-jitsi";
import { useSharedBoard } from "./use-shared-board";

export interface CallSummary {
  durationMs: number;
  goals: SessionGoal[];
  notes: string;
}

interface RoomProps {
  /** The call's address id, for the "Return to call" bar. */
  callId: string;
  setup: CallSetup;
  userName: string;
  avatarUrl: string | null;
  startAudioMuted: boolean;
  startVideoMuted: boolean;
  audioInputLabel?: string;
  videoInputLabel?: string;
  onLeave: (summary: CallSummary) => void;
}

/** If your partner hasn't joined this long after you, they get a ring. */
const RING_AFTER_MS = 4000;

export function CallRoom({ callId, setup, userName, avatarUrl, startAudioMuted, startVideoMuted, audioInputLabel, videoInputLabel, onLeave }: RoomProps) {
  const { session } = setup;
  const me = useAppUser();
  const now = useClock();
  const [joinedAt] = useState(() => Date.now());
  const [panel, setPanel] = useState<CallPanel | null>(null);
  const [board, setBoard] = useState(false);
  const [floating, setFloating] = useState<{ id: number; emoji: string; left: number }[]>([]);
  const [menu, setMenu] = useState<"reactions" | "more" | null>(null);
  const [dialog, setDialog] = useState<"settings" | "shortcuts" | "leave" | null>(null);
  const [chat, setChat] = useState<ChatLine[]>([]);
  const [unread, setUnread] = useState(0);
  const [goals, setGoals] = useState(session.goals);
  const [notes, setNotes] = useState(session.note);
  const [fullscreen, setFullscreen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<CallPanel | null>(null);
  const summaryRef = useRef<CallSummary>({ durationMs: 0, goals, notes });
  const leftRef = useRef(false);
  const partnerFirst = session.partner.name.split(" ")[0];

  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);
  useEffect(() => {
    summaryRef.current = { durationMs: Date.now() - joinedAt, goals, notes };
  }, [goals, notes, now, joinedAt]);

  const showReaction = useCallback((emoji: string) => {
    const id = Date.now() + Math.random();
    setFloating((current) => [...current, { id, emoji, left: 20 + Math.random() * 60 }]);
    window.setTimeout(() => setFloating((current) => current.filter((item) => item.id !== id)), 3200);
  }, []);

  const handleMessage = useCallback(
    (line: ChatLine) => {
      setChat((current) => [...current, line]);
      if (!line.mine && !line.history && panelRef.current !== "chat") {
        setUnread((count) => count + 1);
        toast(line.name, { description: line.text.slice(0, 120), position: "top-center" });
      }
    },
    [],
  );

  const finish = useCallback(() => {
    if (leftRef.current) return;
    leftRef.current = true;
    clearActiveCall();
    if (document.fullscreenElement) void document.exitFullscreen();
    onLeave(summaryRef.current);
  }, [onLeave]);

  const call = useJitsi({
    setup,
    container: stageRef,
    displayName: userName,
    avatarUrl,
    startAudioMuted,
    startVideoMuted,
    audioInputLabel,
    videoInputLabel,
    onReaction: showReaction,
    onMessage: handleMessage,
    onParticipantJoined: (name) => toast(`${name} joined`, { icon: "👋", position: "top-center" }),
    onLeft: finish,
  });

  const boardOpenRef = useRef(false);
  useEffect(() => {
    boardOpenRef.current = board;
  }, [board]);
  const sharedBoard = useSharedBoard({
    room: setup.roomName,
    userId: me.id,
    onPartnerOpened: () => {
      if (!boardOpenRef.current) toast(`${partnerFirst} opened the whiteboard`, { icon: "✏️", position: "top-center", action: { label: "Open", onClick: () => setBoard(true) } });
    },
  });

  // Remember the call in this tab, so leaving the screen by accident offers a way back.
  useEffect(() => {
    if (call.status !== "joined" || leftRef.current) return;
    saveActiveCall({ callId, partner: session.partner.name, topic: session.topic, since: joinedAt, audioMuted: call.audioMuted, videoMuted: call.videoMuted });
  }, [call.status, call.audioMuted, call.videoMuted, callId, session.partner.name, session.topic, joinedAt]);

  // Your partner isn't here yet: ring them once (a notification with Join, and a line in the chat).
  const rang = useRef(false);
  const waiting = call.status === "joined" && call.participants.length === 0;
  useEffect(() => {
    if (!waiting || rang.current) return;
    const timer = window.setTimeout(() => {
      rang.current = true;
      void appFetch<{ rang: boolean }>(`/api/calls/${encodeURIComponent(callId)}/ring`, { method: "POST" })
        .then((result) => result.rang && toast(`We let ${partnerFirst} know you're here.`, { icon: "📞", position: "top-center" }))
        .catch(() => undefined);
    }, RING_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [waiting, callId, partnerFirst]);

  // The phone's back button asks before leaving, instead of dropping the call.
  useEffect(() => {
    const trap = () => window.history.pushState({ svCall: true }, "", window.location.href);
    trap();
    const onBack = () => {
      if (leftRef.current) return;
      trap();
      setMenu(null);
      setDialog("leave");
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const openPanel = useCallback((next: CallPanel) => {
    setPanel((current) => (current === next ? null : next));
    if (next === "chat") setUnread(0);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  }, []);

  const leave = useCallback(() => {
    setDialog(null);
    setLeaving(true);
    call.hangup();
    window.setTimeout(finish, LEAVE_FALLBACK_MS);
  }, [call, finish]);

  useCallShortcuts({ call, toggleFullscreen, openPanel, toggleBoard: () => setBoard((value) => !value), showShortcuts: () => setDialog("shortcuts"), closeAll: () => { setMenu(null); setPanel(null); } });

  /** Ticks a goal in the swap plan, so it's saved for both of you. */
  async function toggleGoal(goal: SessionGoal) {
    const done = !goal.done;
    setGoals((current) => current.map((item) => (item.id === goal.id ? { ...item, done } : item)));
    try {
      await appFetch(`/api/chat/${session.conversationId}/room`, { method: "PATCH", body: { kind: "goal", goalId: goal.id, done } });
    } catch (goalError) {
      setGoals((current) => current.map((item) => (item.id === goal.id ? { ...item, done: !done } : item)));
      toast.error(goalError instanceof Error ? goalError.message : "The goal couldn't be updated.", { position: "top-center" });
    }
  }

  const elapsed = now - joinedAt;
  const scheduledEnd = session.startsAt && session.minutes ? Date.parse(session.startsAt) + session.minutes * 60_000 : null;
  const remaining = scheduledEnd ? scheduledEnd - now : null;
  const alone = call.status === "joined" && call.participants.length === 0;
  const people: CallPerson[] = [
    { id: call.localId || "me", name: `${userName} (you)`, handRaised: call.handRaised, muted: call.audioMuted, cameraOff: call.videoMuted, role: session.youTeach === null ? "In the call" : session.youTeach ? "Teaching" : "Learning" },
    ...call.participants.map((person) => ({ ...person, muted: null as boolean | null, cameraOff: null as boolean | null, role: session.youTeach === null ? "In the call" : session.youTeach ? "Learning" : "Teaching" })),
  ];

  return (
    <div className="fixed inset-0 flex flex-col bg-(--call-bg) text-(--call-text)">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 px-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{session.topic}</p>
          <p className="flex items-center gap-2 text-xs text-(--call-muted)">
            <span className="tabular-nums">{formatClock(elapsed)}</span>
            {remaining !== null && (
              <>
                <span aria-hidden>·</span>
                <span className={cn("tabular-nums", remaining < 5 * 60_000 && "font-semibold text-(--warning)")}>{remaining > 0 ? `${formatClock(remaining)} left` : "Past the booked time"}</span>
              </>
            )}
          </p>
        </div>
        {call.handRaised && <span className="flex items-center gap-1.5 rounded-full bg-(--warning) px-2.5 py-1 text-xs font-semibold text-(--on-status)"><Hand size={13} /> Your hand is up</span>}
        <span className="hidden text-xs text-(--call-muted) md:inline">{clockTime(now)}</span>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3 sm:px-5">
        {/* Stage: Jitsi draws the video here. It stays mounted for the whole call. */}
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl bg-(--call-surface)">
          <div className="absolute inset-0 [&_iframe]:size-full [&_iframe]:border-0" ref={stageRef} />

          {(call.status === "loading" || call.status === "joining") && (
            <div className="absolute inset-0 grid place-items-center bg-(--call-surface)">
              <span className="flex items-center gap-2.5 text-sm text-(--call-muted)"><Loader2 className="animate-spin" size={18} /> {call.status === "loading" ? "Connecting to the video service" : "Joining the call"}</span>
            </div>
          )}

          {call.status === "failed" && (
            <div className="absolute inset-0 grid place-items-center bg-(--call-surface) p-6 text-center">
              <div className="grid max-w-sm justify-items-center gap-3">
                <AlertTriangle className="text-(--warning)" size={28} />
                <p className="text-sm">{call.error || "The call couldn't start."}</p>
                <div className="flex gap-2">
                  <Button onClick={call.retry} size="sm" type="button"><RefreshCw size={14} /> Try again</Button>
                  <Button asChild className="border-(--call-line) bg-transparent text-(--call-text)" size="sm" variant="outline"><Link href="/sessions">Back to sessions</Link></Button>
                </div>
              </div>
            </div>
          )}

          {alone && !board && (
            <div className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-(--call-overlay) px-4 py-1.5 text-[13px] font-semibold backdrop-blur">
              Waiting for {partnerFirst} to join
            </div>
          )}

          {board && (
            <div className="absolute inset-0 z-10">
              <CallWhiteboard board={sharedBoard} onClose={() => setBoard(false)} partnerName={partnerFirst} />
            </div>
          )}

          {/* Reactions float up over the video, on both screens. */}
          <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            <AnimatePresence>
              {floating.map((item) => (
                <motion.span animate={{ y: -320, opacity: [0, 1, 1, 0], scale: [0.6, 1.2, 1, 1] }} className="absolute bottom-6 text-4xl" initial={{ y: 0, opacity: 0 }} key={item.id} style={{ left: `${item.left}%` }} transition={{ duration: 3, ease: "easeOut" }}>
                  {item.emoji}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>

          {leaving && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-(--call-overlay) backdrop-blur-sm">
              <span className="flex items-center gap-2 text-sm"><Loader2 className="animate-spin" size={16} /> Leaving the call</span>
            </div>
          )}
        </div>

        {/* Side panel */}
        <AnimatePresence initial={false}>
          {panel && (
            <motion.aside
              animate={{ opacity: 1, x: 0 }}
              aria-label={PANELS.find((item) => item.id === panel)?.label}
              className="absolute inset-0 z-30 flex flex-col bg-(--call-surface) sm:relative sm:inset-auto sm:w-[22rem] sm:shrink-0 sm:rounded-xl"
              exit={{ opacity: 0, x: 24 }}
              initial={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex shrink-0 items-center gap-1 border-b border-(--call-line) p-2">
                {PANELS.map(({ id, label, icon: Icon }) => (
                  <button aria-pressed={panel === id} className={cn("flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-colors duration-150", panel === id ? "bg-(--call-surface-2) text-(--call-text)" : "text-(--call-muted) hover:text-(--call-text)")} key={id} onClick={() => openPanel(id)} type="button">
                    <Icon size={15} /> <span className="hidden lg:inline">{label}</span>
                  </button>
                ))}
                <button aria-label="Close panel" className="grid size-9 place-items-center rounded-lg text-(--call-muted) hover:bg-(--call-surface-2) hover:text-(--call-text)" onClick={() => setPanel(null)} type="button"><X size={17} /></button>
              </div>

              {panel === "chat" && <CallChatPanel canSend={call.status === "joined"} lines={chat} onSend={call.sendChat} partnerFirst={partnerFirst} />}
              {panel === "agenda" && <CallAgendaPanel goals={goals} minutes={session.minutes ?? null} now={now} onToggle={(goal) => void toggleGoal(goal)} startsAt={session.startsAt ?? null} />}
              {panel === "notes" && <CallNotesPanel notes={notes} onChange={setNotes} />}
              {panel === "people" && <CallPeoplePanel alone={alone} partnerFirst={partnerFirst} people={people} speakingId={call.dominantId} />}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Controls */}
      <footer className="flex shrink-0 items-center justify-between gap-2 px-3 pb-4 sm:px-5">
        <div className="hidden w-48 lg:block" />

        <div className="flex items-center gap-2 sm:gap-3">
          <CallButton icon={call.audioMuted ? MicOff : Mic} label={call.audioMuted ? "Unmute" : "Mute"} off={call.audioMuted} onClick={call.toggleAudio} shortcut="M" />
          <CallButton icon={call.videoMuted ? VideoOff : Video} label={call.videoMuted ? "Turn camera on" : "Turn camera off"} off={call.videoMuted} onClick={call.toggleVideo} shortcut="V" />
          <CallButton active={call.sharing} className="hidden sm:grid" icon={call.sharing ? MonitorX : MonitorUp} label={call.sharing ? "Stop presenting" : "Share your screen"} onClick={call.toggleShare} shortcut="S" />
          <CallButton active={call.handRaised} className="hidden sm:grid" icon={Hand} label={call.handRaised ? "Lower your hand" : "Raise your hand"} onClick={call.toggleHand} shortcut="H" />
          <span className="relative hidden sm:block">
            <CallButton active={menu === "reactions"} icon={SmilePlus} label="Send a reaction" onClick={() => setMenu(menu === "reactions" ? null : "reactions")} />
            <Popover className="left-1/2 flex -translate-x-1/2 gap-1" onClose={() => setMenu(null)} open={menu === "reactions"}>
              {REACTIONS.map((emoji) => (
                <button aria-label={`React ${emoji}`} className="grid size-11 place-items-center rounded-xl text-2xl transition duration-150 hover:scale-110 hover:bg-(--call-surface-2)" key={emoji} onClick={() => { call.sendReaction(emoji); setMenu(null); }} type="button">{emoji}</button>
              ))}
            </Popover>
          </span>
          <CallButton active={board} className="hidden md:grid" icon={PenLine} label={board ? "Close the whiteboard" : "Open the whiteboard"} onClick={() => setBoard((value) => !value)} shortcut="W" />
          <span className="relative">
            <CallButton active={menu === "more"} icon={MoreVertical} label="More options" onClick={() => setMenu(menu === "more" ? null : "more")} />
            <Popover className="max-sm:fixed max-sm:inset-x-3 max-sm:bottom-24 sm:left-1/2 sm:w-64 sm:-translate-x-1/2" onClose={() => setMenu(null)} open={menu === "more"}>
              <div className="sm:hidden">
                <MenuItem icon={call.sharing ? MonitorX : MonitorUp} label={call.sharing ? "Stop presenting" : "Share your screen"} onClick={() => { setMenu(null); call.toggleShare(); }} />
                <MenuItem active={call.handRaised} icon={Hand} label={call.handRaised ? "Lower your hand" : "Raise your hand"} onClick={() => { call.toggleHand(); setMenu(null); }} />
                <MenuItem icon={SmilePlus} label="Send 👍" onClick={() => { call.sendReaction("👍"); setMenu(null); }} />
              </div>
              <div className="md:hidden"><MenuItem active={board} icon={PenLine} label="Whiteboard" onClick={() => { setBoard((value) => !value); setMenu(null); }} /></div>
              <MenuItem active={call.tileView} hint="T" icon={LayoutGrid} label={call.tileView ? "Speaker view" : "Tile view"} onClick={() => { call.toggleTileView(); setMenu(null); }} />
              <MenuItem hint="F" icon={fullscreen ? Minimize : Expand} label={fullscreen ? "Exit full screen" : "Full screen"} onClick={() => { toggleFullscreen(); setMenu(null); }} />
              <div className="my-1 h-px bg-(--call-line)" />
              <MenuItem icon={Settings2} label="Camera and sound" onClick={() => { setDialog("settings"); setMenu(null); }} />
              <MenuItem hint="?" icon={Keyboard} label="Keyboard shortcuts" onClick={() => { setDialog("shortcuts"); setMenu(null); }} />
            </Popover>
          </span>
          <CallButton danger icon={PhoneOff} label="Leave the call" onClick={() => setDialog("leave")} />
        </div>

        <div className="flex w-48 justify-end gap-1.5 max-lg:w-auto">
          {PANELS.map(({ id, label, icon, key }) => (
            <span className={cn("relative", id !== "chat" && "hidden lg:block")} key={id}>
              <CallButton active={panel === id} className={cn("size-10!", panel !== id && "bg-transparent hover:bg-(--call-surface-2)")} icon={icon} label={label} onClick={() => openPanel(id)} shortcut={key} />
              {id === "chat" && unread > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-4.5 place-items-center rounded-full bg-(--primary-solid) text-[10px] font-semibold text-(--on-primary)">{unread}</span>}
            </span>
          ))}
          <span className="lg:hidden"><CallButton active={panel === "people"} className={cn("size-10!", panel !== "people" && "bg-transparent")} icon={UserRound} label="People" onClick={() => openPanel("people")} /></span>
        </div>
      </footer>

      <Modal description="Changes apply straight away." onClose={() => setDialog(null)} open={dialog === "settings"} title="Camera and sound">
        {dialog === "settings" && <CallDeviceSettings call={call} />}
      </Modal>

      <Modal onClose={() => setDialog(null)} open={dialog === "shortcuts"} title="Keyboard shortcuts">
        <p className="mb-3 text-[13px] text-(--text-muted)">These work when you&apos;ve clicked outside the video.</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {SHORTCUTS.map(([key, text]) => (
            <div className="contents" key={key}>
              <dt><kbd className="inline-grid min-w-8 place-items-center rounded-md border border-(--line) bg-(--surface-2) px-1.5 py-0.5 font-mono text-xs font-semibold">{key}</kbd></dt>
              <dd className="text-(--text-muted)">{text}</dd>
            </div>
          ))}
        </dl>
      </Modal>

      <Modal description={`You've been in the call for ${formatClock(elapsed)}.`} onClose={() => setDialog(null)} open={dialog === "leave"} title="Leave the call?">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setDialog(null)} type="button" variant="outline">Stay</Button>
          <Button onClick={leave} type="button" variant="destructive"><PhoneOff size={15} /> Leave call</Button>
        </div>
      </Modal>
    </div>
  );
}
