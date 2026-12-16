"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Your own camera, microphone and screen share for a call.
 * This part is real: it uses the browser's media devices. Only the other person is sample data
 * until the call backend is connected.
 */

export type MediaProblem = "denied" | "missing" | "unsupported" | "busy" | null;

export interface DeviceList {
  mics: MediaDeviceInfo[];
  cams: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
}

const EMPTY_DEVICES: DeviceList = { mics: [], cams: [], speakers: [] };
const LEVEL_EVERY_MS = 90;

function problemFrom(error: unknown): MediaProblem {
  const name = (error as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "unsupported";
}

export function useLocalMedia() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [screen, setScreen] = useState<MediaStream | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [problem, setProblem] = useState<MediaProblem>(null);
  const [starting, setStarting] = useState(true);
  const [devices, setDevices] = useState<DeviceList>(EMPTY_DEVICES);
  const [micId, setMicId] = useState("");
  const [camId, setCamId] = useState("");
  const [speakerId, setSpeakerId] = useState("");
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [level, setLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const screenRef = useRef<MediaStream | null>(null);
  const micOnRef = useRef(true);

  const listDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const all = await navigator.mediaDevices.enumerateDevices();
    setDevices({
      mics: all.filter((device) => device.kind === "audioinput"),
      cams: all.filter((device) => device.kind === "videoinput"),
      speakers: all.filter((device) => device.kind === "audiooutput"),
    });
  }, []);

  /** (Re)opens the camera and microphone with the chosen devices. */
  const start = useCallback(
    async (withCamera: boolean) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setProblem("unsupported");
        setStarting(false);
        return;
      }
      setStarting(true);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      try {
        const next = await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: micId ? { exact: micId } : undefined, noiseSuppression, echoCancellation: true },
          video: withCamera ? { deviceId: camId ? { exact: camId } : undefined, width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        });
        next.getAudioTracks().forEach((track) => (track.enabled = micOnRef.current));
        streamRef.current = next;
        setStream(next);
        setProblem(null);
        await listDevices();
      } catch (error) {
        // Without a camera the call still works with sound only.
        if (withCamera) {
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression, echoCancellation: true }, video: false });
            streamRef.current = audioOnly;
            setStream(audioOnly);
            setCamOn(false);
            setProblem(problemFrom(error) === "denied" ? "denied" : null);
            await listDevices();
            return;
          } catch {
            // Fall through to the problem below.
          }
        }
        streamRef.current = null;
        setStream(null);
        setProblem(problemFrom(error));
      } finally {
        setStarting(false);
      }
    },
    [camId, micId, noiseSuppression, listDevices],
  );

  // Opens the devices when the call screen loads, and again when a device is changed.
  useEffect(() => {
    const timer = window.setTimeout(() => void start(camOn), 0);
    return () => window.clearTimeout(timer);
    // Camera on and off is handled by toggleCamera, without reopening the microphone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  useEffect(() => {
    navigator.mediaDevices?.addEventListener?.("devicechange", listDevices);
    return () => navigator.mediaDevices?.removeEventListener?.("devicechange", listDevices);
  }, [listDevices]);

  // Everything stops when you leave the page, so the camera light goes off.
  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      screenRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  // A live microphone level, for the meter and the "speaking" ring.
  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!track || !micOn) return;
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const context = new AudioCtx();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(new MediaStream([track])).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const value of data) peak = Math.max(peak, Math.abs(value - 128));
      setLevel(Math.min(1, peak / 64));
    }, LEVEL_EVERY_MS);
    return () => {
      window.clearInterval(timer);
      setLevel(0);
      void context.close();
    };
  }, [stream, micOn]);

  const toggleMic = useCallback(() => {
    setMicOn((value) => {
      const next = !value;
      micOnRef.current = next;
      streamRef.current?.getAudioTracks().forEach((track) => (track.enabled = next));
      return next;
    });
  }, []);

  /** Turning the camera off stops it fully, so its light goes off too. */
  const toggleCamera = useCallback(async () => {
    const current = streamRef.current;
    if (camOn) {
      current?.getVideoTracks().forEach((track) => {
        track.stop();
        current.removeTrack(track);
      });
      setCamOn(false);
      setStream(current ? new MediaStream(current.getTracks()) : null);
      return;
    }
    try {
      const video = await navigator.mediaDevices.getUserMedia({ video: { deviceId: camId ? { exact: camId } : undefined, width: { ideal: 1280 }, height: { ideal: 720 } } });
      const merged = new MediaStream([...(current?.getAudioTracks() ?? []), ...video.getVideoTracks()]);
      streamRef.current = merged;
      setStream(merged);
      setCamOn(true);
    } catch (error) {
      setProblem(problemFrom(error));
    }
  }, [camOn, camId]);

  const stopShare = useCallback(() => {
    screenRef.current?.getTracks().forEach((track) => track.stop());
    screenRef.current = null;
    setScreen(null);
  }, []);

  const startShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) return false;
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      // The browser's own "Stop sharing" button ends it here too.
      display.getVideoTracks()[0]?.addEventListener("ended", stopShare);
      screenRef.current = display;
      setScreen(display);
      return true;
    } catch {
      return false;
    }
  }, [stopShare]);

  const stopAll = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    stopShare();
    streamRef.current = null;
    setStream(null);
  }, [stopShare]);

  return {
    stream,
    screen,
    micOn,
    camOn,
    problem,
    starting,
    devices,
    micId,
    camId,
    speakerId,
    noiseSuppression,
    level,
    setMicId,
    setCamId,
    setSpeakerId,
    setNoiseSuppression,
    toggleMic,
    toggleCamera,
    startShare,
    stopShare,
    stopAll,
    retry: () => void start(camOn),
  };
}

export type LocalMedia = ReturnType<typeof useLocalMedia>;
