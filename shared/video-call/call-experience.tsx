"use client";

import { AlertTriangle, ArrowLeft, Loader2, MonitorSmartphone } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { appFetch } from "@/lib/app-api";
import { useAppUser } from "@/shared/auth/app-user-context";
import { clearActiveCall, readActiveCall } from "./active-call";
import { CallFeedback } from "./call-feedback";
import { CallLobby } from "./call-lobby";
import { CallRoom, type CallSummary } from "./call-room";
import type { CallSetup } from "./types";
import { useCallPresence } from "./use-call-presence";
import { useLocalMedia } from "./use-local-media";

const MIRROR_KEY = "sv-call-mirror";

function readMirror() {
  try {
    return window.localStorage.getItem(MIRROR_KEY) !== "0";
  } catch {
    return true;
  }
}

/** The lobby only checks your camera. It's released before joining, so Jitsi can use it. */
function Lobby({ setup, onJoin, partnerHere, otherDevice }: { setup: CallSetup; onJoin: (choice: { audioMuted: boolean; videoMuted: boolean; audioLabel?: string; videoLabel?: string }) => void; partnerHere: boolean; otherDevice: boolean }) {
  const user = useAppUser();
  const media = useLocalMedia();
  const [mirror, setMirrorState] = useState(() => (typeof window === "undefined" ? true : readMirror()));

  function setMirror(value: boolean) {
    setMirrorState(value);
    try {
      window.localStorage.setItem(MIRROR_KEY, value ? "1" : "0");
    } catch {
      // The choice lasts until the page reloads.
    }
  }

  function join() {
    const hasAudio = Boolean(media.stream?.getAudioTracks().length);
    const hasVideo = Boolean(media.stream?.getVideoTracks().length);
    const label = (list: MediaDeviceInfo[], id: string) => (id ? list.find((device) => device.deviceId === id)?.label : undefined);
    const choice = {
      audioMuted: !(media.micOn && hasAudio),
      videoMuted: !(media.camOn && hasVideo),
      audioLabel: label(media.devices.mics, media.micId),
      videoLabel: label(media.devices.cams, media.camId),
    };
    media.stopAll();
    onJoin(choice);
  }

  return <CallLobby media={media} mirror={mirror} onJoin={join} onMirror={setMirror} otherDevice={otherDevice} partnerHere={partnerHere} session={setup.session} userInitials={user.initials} userName={user.name} />;
}

/**
 * A whole call: the lobby to check your camera, the Jitsi call, then feedback.
 * The server decides who may join, and hands out the private room and a signed pass.
 */
export function CallExperience({ callId, resume = false }: { callId: string; resume?: boolean }) {
  const user = useAppUser();
  const [setup, setSetup] = useState<CallSetup | null>(null);
  const [error, setError] = useState("");
  // "Return to call" skips the lobby and rejoins with the same mic and camera settings.
  const [resumed] = useState(() => (resume && typeof window !== "undefined" ? readActiveCall() : null));
  const [stage, setStage] = useState<"lobby" | "call" | "ended" | "moved">(() => (resumed?.callId === callId ? "call" : "lobby"));
  const [choice, setChoice] = useState({ audioMuted: resumed?.audioMuted ?? false, videoMuted: resumed?.videoMuted ?? false } as { audioMuted: boolean; videoMuted: boolean; audioLabel?: string; videoLabel?: string });
  const [summary, setSummary] = useState<CallSummary | null>(null);
  const [joinCount, setJoinCount] = useState(0);

  // One device per person: joining on a second device moves the call there.
  const onMoved = useCallback(() => {
    clearActiveCall();
    setStage("moved");
  }, []);
  const presence = useCallPresence({ room: setup?.roomName ?? null, userId: user.id, inCall: stage === "call", onReplaced: onMoved });

  const load = useCallback(async () => {
    try {
      setSetup(await appFetch<CallSetup>(`/api/calls/${encodeURIComponent(callId)}`));
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "This call couldn't be opened.");
    }
  }, [callId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (error) {
    return (
      <div className="grid min-h-svh place-items-center bg-(--call-bg) p-6 text-(--call-text)">
        <div className="grid max-w-sm justify-items-center gap-4 text-center">
          <AlertTriangle className="text-(--warning)" size={30} />
          <h1 className="font-heading text-xl font-semibold">This call isn&apos;t available</h1>
          <p className="text-sm text-(--call-muted)">{error}</p>
          <Button asChild><Link href="/sessions"><ArrowLeft size={15} /> Back to sessions</Link></Button>
        </div>
      </div>
    );
  }

  if (!setup) {
    return (
      <div className="grid min-h-svh place-items-center bg-(--call-bg) text-(--call-muted)">
        <span className="flex items-center gap-2 text-sm"><Loader2 className="animate-spin" size={18} /> Getting your call ready</span>
      </div>
    );
  }

  if (stage === "moved") {
    return (
      <div className="grid min-h-svh place-items-center bg-(--call-bg) p-6 text-(--call-text)">
        <div className="grid max-w-sm justify-items-center gap-4 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-(--call-surface)"><MonitorSmartphone size={26} /></span>
          <h1 className="font-heading text-xl font-semibold">You joined from another device</h1>
          <p className="text-sm text-(--call-muted)">The call moved to your other device, so it ended here. Each person can be in a call on one device at a time.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              onClick={() => {
                presence.takeOver();
                void load().then(() => {
                  setJoinCount((value) => value + 1);
                  setStage("call");
                });
              }}
              type="button"
            >
              Continue here
            </Button>
            <Button asChild className="border-(--call-line) bg-transparent text-(--call-text)" variant="outline"><Link href={`/messages?room=${setup.session.conversationId}`}>Back to chat</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "ended" && summary) {
    return (
      <CallFeedback
        onRejoin={() => {
          // A fresh pass, in case the old one is close to running out.
          void load().then(() => {
            setJoinCount((value) => value + 1);
            setStage("call");
          });
        }}
        session={setup.session}
        summary={summary}
      />
    );
  }

  if (stage === "call") {
    return (
      <CallRoom
        audioInputLabel={choice.audioLabel}
        avatarUrl={user.avatarUrl}
        callId={callId}
        key={joinCount}
        onLeave={(result) => {
          setSummary(result);
          setStage("ended");
        }}
        setup={setup}
        startAudioMuted={choice.audioMuted}
        startVideoMuted={choice.videoMuted}
        userName={user.name}
        videoInputLabel={choice.videoLabel}
      />
    );
  }

  return (
    <Lobby
      onJoin={(picked) => {
        if (presence.otherDevice) presence.takeOver();
        setChoice(picked);
        setStage("call");
      }}
      otherDevice={presence.otherDevice}
      partnerHere={presence.partnerHere}
      setup={setup}
    />
  );
}
