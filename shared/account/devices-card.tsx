"use client";

import { LogOut, Monitor, Smartphone } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Badge, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { SignedInDevice } from "@/shared/account/devices";
import { Card, CardHeader } from "@/shared/ui/page-parts";

export const ago = (value: string | null) => {
  if (!value) return "a while ago";
  const minutes = Math.round((Date.now() - Date.parse(value)) / 60_000);
  if (minutes < 2) return "just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} hours ago`;
  return `${Math.round(minutes / 1440)} days ago`;
};

/** Every device signed in to this account, so you know what you're signing out before you do. */
export function DevicesCard() {
  const load = useCallback(() => appFetch<SignedInDevice[]>("/api/me/sessions"), []);
  const { data, error, loading, reload } = useApiData(load, "/api/me/sessions");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const others = (data ?? []).filter((device) => !device.current);

  async function signOutOne(device: SignedInDevice) {
    setBusy(device.id);
    try {
      await appFetch("/api/me/sessions", { method: "DELETE", body: { id: device.id } });
      toast.success(`Signed out ${device.browser} on ${device.os}.`);
      await reload();
    } catch (signOutError) {
      toast.error(signOutError instanceof Error ? signOutError.message : "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function signOutOthers() {
    setBusy("all");
    const { error: signOutError } = await createClient().auth.signOut({ scope: "others" });
    setBusy(null);
    setConfirmAll(false);
    if (signOutError) toast.error("That didn't work. Please try again.");
    else {
      toast.success("You were signed out on your other devices.");
      await reload();
    }
  }

  return (
    <Card>
      <CardHeader description="Where your account is signed in right now." title="Your devices" />
      {error && <div className="p-5"><ErrorNote message={error} /></div>}
      {loading && !data && <RowsSkeleton label="Loading your devices" rows={2} />}
      {data && (
        <ul className="divide-y divide-(--line)">
          {data.map((device) => (
            <li className="flex items-center gap-3.5 px-5 py-3.5" key={device.id}>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", device.current ? "bg-(--primary-soft) text-(--on-primary-soft)" : "bg-(--surface-2) text-(--text-muted)")}>
                {device.mobile ? <Smartphone size={17} /> : <Monitor size={17} />}
              </span>
              <span className="grid min-w-0 flex-1">
                <strong className="flex items-center gap-2 text-sm font-semibold">{device.browser} on {device.os} {device.current && <Badge tone="success">This device</Badge>}</strong>
                <small className="truncate text-[13px] text-(--text-muted)">
                  {device.current ? "Active now" : `Last active ${ago(device.lastActiveAt)}`}
                  {device.ip && ` · ${device.ip}`} · signed in {new Date(device.signedInAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </small>
              </span>
              {!device.current && (
                <Button disabled={Boolean(busy)} onClick={() => void signOutOne(device)} size="sm" type="button" variant="outline">
                  {busy === device.id ? "Signing out" : "Sign out"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--line) px-5 py-3.5">
          <small className="text-[13px] text-(--text-muted)">{others.length ? `${others.length} other ${others.length === 1 ? "device" : "devices"} signed in.` : "Only this device is signed in."}</small>
          {others.length > 0 &&
            (confirmAll ? (
              <span className="flex gap-2">
                <Button onClick={() => setConfirmAll(false)} size="sm" type="button" variant="ghost">Keep them</Button>
                <Button disabled={busy === "all"} onClick={() => void signOutOthers()} size="sm" type="button" variant="destructive"><LogOut size={14} /> Sign out {others.length}</Button>
              </span>
            ) : (
              <Button onClick={() => setConfirmAll(true)} size="sm" type="button" variant="outline"><LogOut size={14} /> Sign out all others</Button>
            ))}
        </div>
      )}
    </Card>
  );
}
