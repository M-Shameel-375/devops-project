"use client";

import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { LocalMedia } from "./use-local-media";

/** Plays a stream in a video element. Your own view is mirrored, like a mirror. */
export function StreamVideo({ stream, mirrored = false, contain = false, className }: { stream: MediaStream | null; mirrored?: boolean; contain?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  return <video autoPlay className={cn("size-full", contain ? "object-contain" : "object-cover", mirrored && "-scale-x-100", className)} muted playsInline ref={ref} />;
}

/** Five bars that rise with your voice. */
export function LevelBars({ level, className }: { level: number; className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-3.5 items-end gap-0.5", className)}>
      {[0.12, 0.3, 0.5, 0.7, 0.88].map((step, index) => (
        <span className={cn("w-1 rounded-full transition-[height,background-color] duration-100", level > step ? "bg-(--primary-solid)" : "bg-(--call-line)")} key={index} style={{ height: `${30 + index * 17}%` }} />
      ))}
    </span>
  );
}

/** A round control in the call bar, with an optional red "off" state. */
export function CallButton({ icon: Icon, label, onClick, active = false, off = false, danger = false, shortcut, children, className }: { icon: LucideIcon; label: string; onClick?: () => void; active?: boolean; off?: boolean; danger?: boolean; shortcut?: string; children?: ReactNode; className?: string }) {
  return (
    <button
      aria-label={label}
      aria-pressed={active || off ? true : undefined}
      className={cn(
        "group relative grid size-11 shrink-0 place-items-center rounded-full transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid) active:scale-95 sm:size-12",
        danger ? "w-16 bg-(--call-danger) text-(--call-text) hover:brightness-110 sm:w-18" : off ? "bg-(--call-danger) text-(--call-text) hover:brightness-110" : active ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--call-surface-2) text-(--call-text) hover:bg-(--call-line)",
        className,
      )}
      onClick={onClick}
      title={shortcut ? `${label} (${shortcut})` : label}
      type="button"
    >
      <Icon size={20} />
      {children}
    </button>
  );
}

/** Camera, microphone and speaker choices, used in the lobby and in the call. */
export function DeviceSettings({ media, mirror, onMirror }: { media: LocalMedia; mirror: boolean; onMirror: (value: boolean) => void }) {
  const field = (id: string, label: string, value: string, options: MediaDeviceInfo[], onChange: (value: string) => void, empty: string) => (
    <div className="grid gap-1.5">
      <Label className="text-[13px] font-semibold" htmlFor={id}>{label}</Label>
      <select
        className="h-10 w-full rounded-lg border border-(--line-strong) bg-(--surface) px-3 text-sm outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow) disabled:opacity-60"
        disabled={!options.length}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {!options.length && <option value="">{empty}</option>}
        {options.length > 0 && <option value="">System default</option>}
        {options.map((device, index) => (
          <option key={device.deviceId || index} value={device.deviceId}>{device.label || `${label} ${index + 1}`}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="grid gap-4">
      {field("call-cam", "Camera", media.camId, media.devices.cams, media.setCamId, "No camera found")}
      <div className="grid gap-1.5">
        {field("call-mic", "Microphone", media.micId, media.devices.mics, media.setMicId, "No microphone found")}
        <span className="flex items-center gap-2 text-xs text-(--text-muted)"><LevelBars className="[&>span]:bg-(--surface-3)" level={media.level} /> Speak to test your microphone</span>
      </div>
      {field("call-speaker", "Speaker", media.speakerId, media.devices.speakers, media.setSpeakerId, "Your browser picks the speaker")}
      <label className="flex items-center justify-between gap-3 rounded-lg border border-(--line) px-3 py-2.5 text-sm">
        <span><strong className="block font-semibold">Noise suppression</strong><small className="text-xs text-(--text-muted)">Filters keyboard and fan noise.</small></span>
        <Switch checked={media.noiseSuppression} onCheckedChange={media.setNoiseSuppression} />
      </label>
      <label className="flex items-center justify-between gap-3 rounded-lg border border-(--line) px-3 py-2.5 text-sm">
        <span><strong className="block font-semibold">Mirror my video</strong><small className="text-xs text-(--text-muted)">Only changes how you see yourself.</small></span>
        <Switch checked={mirror} onCheckedChange={onMirror} />
      </label>
    </div>
  );
}

export const formatClock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${hours ? `${hours}:` : ""}${String(minutes).padStart(hours ? 2 : 1, "0")}:${String(seconds).padStart(2, "0")}`;
};
