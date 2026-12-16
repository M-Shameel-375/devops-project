"use client";

import { AlertTriangle, ArrowLeft, CalendarDays, Clock3, Loader2, Mic, MicOff, RefreshCw, Settings2, Target, Video, VideoOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CallButton, DeviceSettings, LevelBars, StreamVideo } from "./call-parts";
import type { CallSession } from "./types";
import type { LocalMedia } from "./use-local-media";

const PROBLEMS = {
  denied: { title: "Camera and microphone are blocked", text: "Click the camera icon in your browser's address bar, allow access, then try again." },
  missing: { title: "No camera or microphone found", text: "Plug one in, or join with sound only from another device." },
  busy: { title: "Your camera is in use", text: "Close other apps or tabs using it (like another call), then try again." },
  unsupported: { title: "This browser can't make calls", text: "Use a recent Chrome, Edge, Firefox or Safari." },
} as const;

export function CallLobby({ session, media, userName, userInitials, mirror, onMirror, onJoin, partnerHere = false, otherDevice = false }: { session: CallSession; media: LocalMedia; userName: string; userInitials: string; mirror: boolean; onMirror: (value: boolean) => void; onJoin: () => void; partnerHere?: boolean; otherDevice?: boolean }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const problem = media.problem ? PROBLEMS[media.problem] : null;
  const showVideo = media.camOn && Boolean(media.stream?.getVideoTracks().length);
  const micLive = media.micOn && Boolean(media.stream?.getAudioTracks().length);
  const partnerFirst = session.partner.name.split(" ")[0];
  const when = session.startsAt ? new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(session.startsAt)) : null;

  return (
    <div className="min-h-svh bg-(--call-bg) text-(--call-text)">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Link className="flex items-center gap-2 text-sm font-semibold text-(--call-muted) transition-colors duration-150 hover:text-(--call-text)" href="/sessions"><ArrowLeft size={16} /> Sessions</Link>
        <span className="[&_*]:text-(--call-text)"><Brand /></span>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:pt-6">
        <section aria-label="Your camera preview">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-(--call-surface) shadow-(--shadow-lg)">
            {showVideo ? (
              <StreamVideo mirrored={mirror} stream={media.stream} />
            ) : (
              <div className="grid size-full place-items-center">
                {media.starting ? (
                  <span className="flex items-center gap-2 text-sm text-(--call-muted)"><Loader2 className="animate-spin" size={18} /> Starting your camera</span>
                ) : (
                  <span className="grid justify-items-center gap-3">
                    <span className="grid size-24 place-items-center rounded-full bg-(--primary-soft) font-heading text-3xl font-semibold text-(--on-primary-soft)">{userInitials}</span>
                    <span className="text-sm text-(--call-muted)">{media.camOn ? "No camera picture" : "Your camera is off"}</span>
                  </span>
                )}
              </div>
            )}

            <span className="absolute top-3 left-3 rounded-full bg-(--call-overlay) px-3 py-1 text-xs font-semibold backdrop-blur">{userName}</span>
            {media.micOn && media.stream && (
              <span className="absolute top-3 right-3 flex items-center gap-2 rounded-full bg-(--call-overlay) px-3 py-1.5 backdrop-blur"><Mic size={13} /><LevelBars level={media.level} /></span>
            )}

            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-3">
              <CallButton icon={micLive ? Mic : MicOff} label={micLive ? "Mute microphone" : "Unmute microphone"} off={!micLive} onClick={media.stream ? media.toggleMic : media.retry} />
              <CallButton icon={showVideo ? Video : VideoOff} label={showVideo ? "Turn camera off" : "Turn camera on"} off={!showVideo} onClick={() => (media.stream ? void media.toggleCamera() : media.retry())} />
              <CallButton icon={Settings2} label="Camera and sound settings" onClick={() => setSettingsOpen(true)} />
            </div>
          </div>

          {problem && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-(--warning-line) bg-(--warning-soft) p-4 text-(--text)">
              <AlertTriangle className="mt-0.5 shrink-0 text-(--warning)" size={18} />
              <div className="min-w-0 flex-1">
                <strong className="text-sm font-semibold">{problem.title}</strong>
                <p className="mt-0.5 text-[13px] text-(--text-muted)">{problem.text}</p>
              </div>
              <Button onClick={media.retry} size="sm" type="button" variant="outline"><RefreshCw size={14} /> Try again</Button>
            </div>
          )}
        </section>

        <section className="grid gap-6">
          <div>
            <p className="text-[13px] font-semibold text-(--primary-text)">{session.youTeach === null ? "Swap call" : session.youTeach ? "You're teaching" : "You're learning"}</p>
            <h1 className="mt-1 font-heading text-[clamp(1.6rem,3vw,2.2rem)] leading-tight font-semibold">{session.topic}</h1>
            <div className="mt-3 grid gap-1.5 text-sm text-(--call-muted)">
              {when ? <span className="flex items-center gap-2"><CalendarDays size={15} /> {when}</span> : <span>Started from your swap chat. {session.partner.name.split(" ")[0]} gets the link there.</span>}
              {session.minutes && <span className="flex items-center gap-2"><Clock3 size={15} /> {session.minutes} minutes</span>}
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-(--call-surface) p-3.5">
            <span className="relative grid size-11 place-items-center rounded-full bg-(--primary-soft) font-semibold text-(--on-primary-soft)">
              {session.partner.initials}
              <span className={cn("absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2 border-(--call-surface)", partnerHere || session.partner.online ? "bg-(--success)" : "bg-(--call-muted)")} />
            </span>
            <span className="grid min-w-0">
              <strong className="truncate text-sm font-semibold">{session.partner.name}</strong>
              <small className="text-[13px] text-(--call-muted)">{partnerHere ? <span className="font-semibold text-(--success)">{partnerFirst} is in the call, waiting for you</span> : session.partner.online ? `${partnerFirst} is online now` : `${partnerFirst} was last seen a while ago`}</small>
            </span>
          </div>

          {session.goals.length > 0 && (
            <div className="rounded-xl bg-(--call-surface) p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-(--call-muted)"><Target size={13} /> Goals</p>
              <ul className="grid gap-1 text-sm">
                {session.goals.map((goal) => (
                  <li className={cn("flex items-center gap-2", goal.done && "text-(--call-muted) line-through")} key={goal.id}>
                    <span className={cn("size-1.5 shrink-0 rounded-full", goal.done ? "bg-(--call-muted)" : "bg-(--primary-solid)")} /> {goal.title}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-2">
            {otherDevice && (
              <p className="rounded-xl border border-(--warning)/40 bg-(--warning)/10 px-3 py-2 text-[13px]">
                You&apos;re already in this call on another device. Joining here moves the call to this device, and the other one leaves.
              </p>
            )}
            <Button className="h-12 text-base" disabled={media.starting} onClick={onJoin} type="button">
              {media.starting ? <Loader2 className="animate-spin" size={18} /> : <Video size={18} />} {otherDevice ? "Join here instead" : "Join now"}
            </Button>
            <p className="text-center text-xs text-(--call-muted)">
              {micLive ? "Your microphone is on." : "You'll join muted."} {showVideo ? "Your camera is on." : "Your camera is off."}
            </p>
          </div>
        </section>
      </main>

      <Modal description="These stay set for the rest of the call." onClose={() => setSettingsOpen(false)} open={settingsOpen} title="Camera and sound">
        <DeviceSettings media={media} mirror={mirror} onMirror={onMirror} />
      </Modal>
    </div>
  );
}
