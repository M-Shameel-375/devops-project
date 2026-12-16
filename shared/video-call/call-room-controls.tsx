"use client";

import { Loader2, MessageSquare, NotebookPen, Target, Users, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { JitsiCall, JitsiDevices } from "./use-jitsi";

export type CallPanel = "chat" | "agenda" | "notes" | "people";

export const REACTIONS = ["👍", "👏", "❤️", "😂", "🎉", "🤔"];
export const PANELS: { id: CallPanel; label: string; icon: LucideIcon; key: string }[] = [
  { id: "chat", label: "Chat", icon: MessageSquare, key: "C" },
  { id: "agenda", label: "Agenda", icon: Target, key: "A" },
  { id: "notes", label: "Notes", icon: NotebookPen, key: "N" },
  { id: "people", label: "People", icon: Users, key: "P" },
];
export const SHORTCUTS = [
  ["M", "Mute or unmute"],
  ["V", "Camera on or off"],
  ["S", "Share your screen"],
  ["H", "Raise or lower your hand"],
  ["W", "Whiteboard"],
  ["T", "Tile view"],
  ["C", "Chat"],
  ["A", "Agenda"],
  ["N", "Notes"],
  ["P", "People"],
  ["F", "Full screen"],
  ["?", "These shortcuts"],
  ["Esc", "Close a panel"],
];
/** If Jitsi doesn't confirm the hang-up, the call screen closes anyway after this long. */
export const LEAVE_FALLBACK_MS = 2500;

export const clockTime = (time: number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(time));

export function useClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** A small menu that opens above a control. */
export function Popover({ open, onClose, children, className }: { open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !ref.current?.parentElement?.contains(event.target as Node) && onClose();
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className={cn("absolute bottom-[calc(100%+10px)] z-40 rounded-xl border border-(--call-line) bg-(--call-surface) p-1.5 shadow-(--shadow-lg)", className)}
          exit={{ opacity: 0, y: 6, scale: 0.97 }}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          ref={ref}
          transition={{ duration: 0.14 }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function MenuItem({ icon: Icon, label, onClick, hint, active }: { icon: LucideIcon; label: string; onClick: () => void; hint?: string; active?: boolean }) {
  return (
    <button className={cn("flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors duration-150 hover:bg-(--call-surface-2)", active && "text-(--primary-text)")} onClick={onClick} type="button">
      <Icon size={17} /> <span className="flex-1">{label}</span>
      {hint && <kbd className="rounded bg-(--call-surface-2) px-1.5 text-[11px] text-(--call-muted)">{hint}</kbd>}
    </button>
  );
}

/** Camera, microphone and speaker for the running call, read from and set through Jitsi. */
export function CallDeviceSettings({ call }: { call: JitsiCall }) {
  const [devices, setDevices] = useState<{ available: JitsiDevices; current: Record<string, { deviceId: string } | undefined> } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void call.getDevices().then((result) => !cancelled && result && setDevices(result));
    return () => {
      cancelled = true;
    };
    // Read once when the settings open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!devices) return <p className="flex items-center gap-2 text-sm text-(--text-muted)"><Loader2 className="animate-spin" size={15} /> Reading your devices</p>;

  const field = (kind: keyof JitsiDevices, label: string) => {
    const options = devices.available[kind] ?? [];
    return (
      <div className="grid gap-1.5" key={kind}>
        <Label className="text-[13px] font-semibold" htmlFor={`jitsi-${kind}`}>{label}</Label>
        <select
          className="h-10 w-full rounded-lg border border-(--line-strong) bg-(--surface) px-3 text-sm outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow) disabled:opacity-60"
          defaultValue={devices.current[kind]?.deviceId ?? ""}
          disabled={!options.length}
          id={`jitsi-${kind}`}
          onChange={(event) => {
            const device = options.find((item) => item.deviceId === event.target.value);
            if (device) call.setDevice(kind, device);
          }}
        >
          {!options.length && <option value="">Not available in this browser</option>}
          {options.map((device, index) => <option key={device.deviceId || index} value={device.deviceId}>{device.label || `${label} ${index + 1}`}</option>)}
        </select>
      </div>
    );
  };

  return <div className="grid gap-4">{field("videoInput", "Camera")}{field("audioInput", "Microphone")}{field("audioOutput", "Speaker")}</div>;
}
