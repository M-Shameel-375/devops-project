"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import type { CallSetup } from "./types";

/**
 * Runs a Jitsi (JaaS) call inside the page. Jitsi draws the video; our own buttons drive it
 * through its External API, and its events keep our screen in step.
 * Reference: https://jitsi.github.io/handbook/docs/dev-guide/dev-guide-iframe
 */

interface DeviceInfo {
  deviceId: string;
  label: string;
}

export interface JitsiDevices {
  audioInput: DeviceInfo[];
  audioOutput: DeviceInfo[];
  videoInput: DeviceInfo[];
}

interface JitsiApi {
  executeCommand(command: string, ...args: unknown[]): void;
  addListener(event: string, listener: (data: never) => void): void;
  dispose(): void;
  getAvailableDevices(): Promise<JitsiDevices>;
  getCurrentDevices(): Promise<{ audioInput?: DeviceInfo; audioOutput?: DeviceInfo; videoInput?: DeviceInfo }>;
  setAudioInputDevice(label: string, deviceId: string): void;
  setAudioOutputDevice(label: string, deviceId: string): void;
  setVideoInputDevice(label: string, deviceId: string): void;
}

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (domain: string, options: Record<string, unknown>) => JitsiApi;
  }
}

export interface Participant {
  id: string;
  name: string;
  handRaised: boolean;
}

export interface ChatLine {
  id: string;
  mine: boolean;
  name: string;
  text: string;
  at: number;
  /** Sent before you joined. Jitsi replays these on join; they're shown quietly, without a pop-up. */
  history?: boolean;
}

export type JitsiStatus = "loading" | "joining" | "joined" | "failed" | "left";

const scripts = new Map<string, Promise<void>>();

/** Loads Jitsi's script once per page. */
function loadScript(url: string) {
  const cached = scripts.get(url);
  if (cached) return cached;
  const promise = new Promise<void>((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) return resolve();
    const script = Object.assign(document.createElement("script"), { src: url, async: true });
    script.onload = () => resolve();
    script.onerror = () => {
      scripts.delete(url);
      reject(new Error("The video service couldn't be reached. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  scripts.set(url, promise);
  return promise;
}

const REACTION_PREFIX = "sv-reaction:";
/**
 * If the call hasn't started by then, something is wrong, so we say so.
 * Joining JaaS often takes 10 to 20 seconds, so this leaves plenty of room.
 * There is no "join without the pass" fallback: JaaS rooms need the pass, and without it
 * you'd sit alone on a "waiting for the host" screen.
 */
const JOIN_TIMEOUT_MS = 45_000;
const JOIN_FAILED = "The call couldn't connect. Check your connection and try again. If it keeps happening, the video call settings need checking.";

interface Options {
  setup: CallSetup;
  container: RefObject<HTMLDivElement | null>;
  displayName: string;
  avatarUrl: string | null;
  startAudioMuted: boolean;
  startVideoMuted: boolean;
  /** Device labels picked in the lobby. */
  audioInputLabel?: string;
  videoInputLabel?: string;
  onReaction: (emoji: string, fromMe: boolean) => void;
  onMessage: (line: ChatLine) => void;
  onParticipantJoined: (name: string) => void;
  onLeft: () => void;
}

export function useJitsi({ setup, container, displayName, avatarUrl, startAudioMuted, startVideoMuted, audioInputLabel, videoInputLabel, onReaction, onMessage, onParticipantJoined, onLeft }: Options) {
  const apiRef = useRef<JitsiApi | null>(null);
  const [status, setStatus] = useState<JitsiStatus>("loading");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [localId, setLocalId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [audioMuted, setAudioMuted] = useState(startAudioMuted);
  const [videoMuted, setVideoMuted] = useState(startVideoMuted);
  const [sharing, setSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [tileView, setTileView] = useState(false);
  const [dominantId, setDominantId] = useState("");
  const [filmstripShown, setFilmstripShown] = useState(true);
  const filmstripPending = useRef(false);
  const joinedAtRef = useRef(0);
  const participantsRef = useRef<Participant[]>([]);
  const localIdRef = useRef("");
  const handlers = useRef({ onReaction, onMessage, onParticipantJoined, onLeft });

  useEffect(() => {
    handlers.current = { onReaction, onMessage, onParticipantJoined, onLeft };
  }, [onReaction, onMessage, onParticipantJoined, onLeft]);

  const updateParticipants = useCallback((next: (current: Participant[]) => Participant[]) => {
    setParticipants((current) => {
      const value = next(current);
      participantsRef.current = value;
      return value;
    });
  }, []);

  // The call itself. It's set up once per join, and closed when you leave the page.
  useEffect(() => {
    const parentNode = container.current;
    if (!parentNode) return;
    let disposed = false;
    let joined = false;
    const withPass = Boolean(setup.jwt);
    const timeout = window.setTimeout(() => {
      if (disposed || joined) return;
      setError(JOIN_FAILED);
      setStatus("failed");
    }, JOIN_TIMEOUT_MS);

    loadScript(setup.scriptUrl)
      .then(() => {
        if (disposed || !window.JitsiMeetExternalAPI) return;
        setStatus("joining");
        const api = new window.JitsiMeetExternalAPI(setup.domain, {
          roomName: setup.roomName,
          ...(withPass && setup.jwt && { jwt: setup.jwt }),
          parentNode,
          width: "100%",
          height: "100%",
          lang: "en",
          userInfo: { displayName },
          ...(audioInputLabel || videoInputLabel ? { devices: { ...(audioInputLabel && { audioInput: audioInputLabel }), ...(videoInputLabel && { videoInput: videoInputLabel }) } } : {}),
          configOverwrite: {
            // Our own lobby already checked the camera, so Jitsi's is skipped.
            prejoinConfig: { enabled: false },
            prejoinPageEnabled: false,
            startWithAudioMuted: startAudioMuted,
            startWithVideoMuted: startVideoMuted,
            // Our buttons replace Jitsi's toolbar.
            toolbarButtons: [],
            toolbarConfig: { alwaysVisible: false, initialTimeout: 0, timeout: 0 },
            notifications: [],
            disableDeepLinking: true,
            disableInviteFunctions: true,
            hideConferenceSubject: true,
            hideConferenceTimer: true,
            readOnlyName: true,
            disableProfile: true,
            disableReactions: true,
            enableClosePage: false,
            securityUi: { hideLobbyButton: true },
            participantsPane: { enabled: false },
            // One picture of yourself only: no extra strips of thumbnails at the top or on stage.
            filmstrip: { disableStageFilmstrip: true, disableTopPanel: true, disableResizable: true },
            disableSelfViewSettings: true,
            disableTileEnlargement: true,
            subject: setup.session.topic,
          },
          interfaceConfigOverwrite: {
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            SHOW_BRAND_WATERMARK: false,
            SHOW_CHROME_EXTENSION_BANNER: false,
            MOBILE_APP_PROMO: false,
            DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
          },
        });
        apiRef.current = api;

        const on = <T,>(event: string, listener: (data: T) => void) => api.addListener(event, listener as (data: never) => void);

        on<{ id: string }>("videoConferenceJoined", ({ id }) => {
          joined = true;
          joinedAtRef.current = Date.now();
          window.clearTimeout(timeout);
          localIdRef.current = id;
          setLocalId(id);
          setStatus("joined");
          if (avatarUrl) api.executeCommand("avatarUrl", avatarUrl);
        });
        on<{ id: string; displayName?: string }>("participantJoined", ({ id, displayName: name }) => {
          const joinedName = name || "Your partner";
          updateParticipants((current) => [...current.filter((item) => item.id !== id), { id, name: joinedName, handRaised: false }]);
          handlers.current.onParticipantJoined(joinedName);
        });
        on<{ id: string }>("participantLeft", ({ id }) => updateParticipants((current) => current.filter((item) => item.id !== id)));
        on<{ id: string; displayname?: string }>("displayNameChange", ({ id, displayname }) => {
          if (displayname) updateParticipants((current) => current.map((item) => (item.id === id ? { ...item, name: displayname } : item)));
        });
        on<{ muted: boolean }>("audioMuteStatusChanged", ({ muted }) => setAudioMuted(muted));
        on<{ muted: boolean }>("videoMuteStatusChanged", ({ muted }) => setVideoMuted(muted));
        on<{ on: boolean }>("screenSharingStatusChanged", ({ on: active }) => setSharing(active));
        on<{ enabled: boolean }>("tileViewChanged", ({ enabled }) => setTileView(enabled));
        on<{ id: string }>("dominantSpeakerChanged", ({ id }) => setDominantId(id));
        on<{ visible: boolean }>("filmstripDisplayChanged", ({ visible }) => {
          filmstripPending.current = false;
          setFilmstripShown(visible);
        });
        on<{ id: string; handRaised: number | boolean }>("raiseHandUpdated", ({ id, handRaised: raised }) => {
          const up = Boolean(raised);
          if (id === localIdRef.current) setHandRaised(up);
          updateParticipants((current) => current.map((item) => (item.id === id ? { ...item, handRaised: up } : item)));
        });
        on<{ from: string; nick?: string; message: string; privateMessage?: boolean; stamp?: string }>("incomingMessage", ({ from, nick, message, stamp }) => {
          const at = stamp ? Date.parse(stamp) || Date.now() : Date.now();
          // Messages from before you joined (Jitsi sends the room's recent history) go in quietly.
          const history = !joinedAtRef.current || at < joinedAtRef.current - 2000;
          handlers.current.onMessage({ id: `${from}-${stamp ?? Date.now()}-${Math.random()}`, mine: history && nick === displayName, name: nick || "Partner", text: message, at, history });
        });
        on<{ data?: { eventData?: { text?: string } } }>("endpointTextMessageReceived", ({ data }) => {
          const text = data?.eventData?.text ?? "";
          if (text.startsWith(REACTION_PREFIX)) handlers.current.onReaction(text.slice(REACTION_PREFIX.length), false);
        });
        on<{ message?: string; name?: string; isFatal?: boolean }>("errorOccurred", ({ message, name, isFatal }) => {
          console.warn("Jitsi:", name, message);
          // A rejected pass or a dropped connection ends the attempt with a clear message.
          if (isFatal && !joined) {
            window.clearTimeout(timeout);
            setError(/auth|password|token|jwt|notAllowed/i.test(`${name} ${message}`) ? "The video service didn't accept this call's pass. The JaaS key settings need checking." : JOIN_FAILED);
            setStatus("failed");
          }
        });
        on<{ type?: string; message?: string }>("cameraError", () => setVideoMuted(true));
        on<{ type?: string; message?: string }>("micError", () => setAudioMuted(true));
        on("readyToClose", () => {
          setStatus("left");
          handlers.current.onLeft();
        });
      })
      .catch((loadError: Error) => {
        if (disposed) return;
        setError(loadError.message);
        setStatus("failed");
      });

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      apiRef.current?.dispose();
      apiRef.current = null;
    };
    // A new call starts only when the room or a retry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup.roomName, setup.jwt, attempt]);

  const command = useCallback((name: string, ...args: unknown[]) => apiRef.current?.executeCommand(name, ...args), []);

  // On your own, Jitsi shows you on the big screen and again as a thumbnail. The thumbnail
  // strip is hidden until your partner arrives, so you only see yourself once.
  const wantFilmstrip = participants.length > 0;
  useEffect(() => {
    if (status !== "joined" || filmstripPending.current || filmstripShown === wantFilmstrip) return;
    filmstripPending.current = true;
    command("toggleFilmStrip");
    const reset = window.setTimeout(() => (filmstripPending.current = false), 1500);
    return () => window.clearTimeout(reset);
  }, [status, filmstripShown, wantFilmstrip, command]);

  const sendReaction = useCallback(
    (emoji: string) => {
      for (const person of participantsRef.current) command("sendEndpointTextMessage", person.id, `${REACTION_PREFIX}${emoji}`);
      handlers.current.onReaction(emoji, true);
    },
    [command],
  );

  const sendChat = useCallback(
    (text: string) => {
      command("sendChatMessage", text);
      handlers.current.onMessage({ id: `me-${Date.now()}`, mine: true, name: displayName, text, at: Date.now() });
    },
    [command, displayName],
  );

  return {
    status,
    error,
    localId,
    participants,
    audioMuted,
    videoMuted,
    sharing,
    handRaised,
    tileView,
    dominantId,
    toggleAudio: () => command("toggleAudio"),
    toggleVideo: () => command("toggleVideo"),
    toggleShare: () => command("toggleShareScreen"),
    toggleHand: () => command("toggleRaiseHand"),
    toggleTileView: () => command("toggleTileView"),
    hangup: () => command("hangup"),
    sendReaction,
    sendChat,
    getDevices: async () => {
      const api = apiRef.current;
      if (!api) return null;
      const [available, current] = await Promise.all([api.getAvailableDevices(), api.getCurrentDevices()]);
      return { available, current };
    },
    setDevice: (kind: keyof JitsiDevices, device: DeviceInfo) => {
      const api = apiRef.current;
      if (!api) return;
      if (kind === "audioInput") api.setAudioInputDevice(device.label, device.deviceId);
      if (kind === "audioOutput") api.setAudioOutputDevice(device.label, device.deviceId);
      if (kind === "videoInput") api.setVideoInputDevice(device.label, device.deviceId);
    },
    retry: () => {
      setError("");
      setStatus("loading");
      setAttempt((value) => value + 1);
    },
  };
}

export type JitsiCall = ReturnType<typeof useJitsi>;
