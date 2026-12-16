"use client";

import { Ban, CheckCircle2, CircleAlert, KeyRound, LifeBuoy, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, Badge, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { SignedInDevice } from "@/shared/account/devices";
import { useAppUser } from "@/shared/auth/app-user-context";
import { Card, CardHeader } from "@/shared/ui/page-parts";

interface BlockedPerson {
  id: string;
  name: string;
  initials: string;
  avatarUrl: string | null;
}

/** A short check of the things that keep an account safe, with what to fix. */
export function SecurityCheckup() {
  const user = useAppUser();
  const loadDevices = useCallback(() => appFetch<SignedInDevice[]>("/api/me/sessions"), []);
  const { data: devices } = useApiData(loadDevices, "/api/me/sessions");
  const checks = [
    { done: user.emailVerified, title: user.emailVerified ? "Email confirmed" : "Confirm your email", text: user.emailVerified ? "We can reach you if something changes." : "Open the link we emailed you, so you can always get back in." },
    { done: true, title: user.hasPassword ? "Password set" : "Signed in with Google", text: user.hasPassword ? "Change it if you've used it anywhere else." : "Google keeps your password, so there's none to leak here." },
    { done: !devices || devices.length <= 3, title: devices ? `Signed in on ${devices.length} ${devices.length === 1 ? "device" : "devices"}` : "Checking your devices", text: devices && devices.length > 3 ? "Sign out of the ones you don't use any more." : "Only devices you use, as far as we can tell." },
  ];
  const done = checks.filter((check) => check.done).length;

  return (
    <Card className="overflow-hidden">
      <div className={cn("flex items-center gap-4 px-5 py-4", done === checks.length ? "bg-(--success-soft)" : "bg-(--warning-soft)")}>
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl bg-(--surface)", done === checks.length ? "text-(--success)" : "text-(--warning)")}><ShieldCheck size={22} /></span>
        <span className="grid">
          <strong className="font-heading text-lg font-semibold">{done === checks.length ? "Your account looks safe" : "A few things to check"}</strong>
          <small className="text-[13px] text-(--text-muted)">{done} of {checks.length} checks done</small>
        </span>
      </div>
      <ul className="divide-y divide-(--line)">
        {checks.map((check) => (
          <li className="flex items-start gap-3 px-5 py-3.5" key={check.title}>
            {check.done ? <CheckCircle2 className="mt-0.5 shrink-0 text-(--success)" size={18} /> : <CircleAlert className="mt-0.5 shrink-0 text-(--warning)" size={18} />}
            <span className="grid">
              <strong className="text-sm">{check.title}</strong>
              <small className="text-[13px] text-(--text-muted)">{check.text}</small>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const PROVIDERS: Record<string, { label: string; icon: typeof Mail }> = { email: { label: "Email and password", icon: KeyRound }, google: { label: "Google", icon: Mail } };

/** The ways you can sign in, read from your account. */
export function SignInMethods() {
  const user = useAppUser();
  const [methods, setMethods] = useState<string[] | null>(null);

  useEffect(() => {
    let live = true;
    createClient()
      .auth.getUserIdentities()
      .then(({ data }) => live && setMethods((data?.identities ?? []).map((identity) => identity.provider)))
      .catch(() => live && setMethods([]));
    return () => {
      live = false;
    };
  }, []);

  // When the list can't be read, fall back to what the account already tells us.
  const shown = methods?.length ? methods : user.hasPassword ? ["email"] : ["google"];

  return (
    <Card>
      <CardHeader description="Any of these opens your account." title="Ways to sign in" />
      <ul className="divide-y divide-(--line)">
        {Object.entries(PROVIDERS).map(([id, { label, icon: Icon }]) => {
          const on = shown.includes(id);
          return (
            <li className="flex items-center gap-3 px-5 py-3.5" key={id}>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--surface-2) text-(--text-muted)"><Icon size={16} /></span>
              <span className="grid min-w-0 flex-1">
                <strong className="text-sm">{label}</strong>
                <small className="text-[13px] text-(--text-muted)">{id === "email" ? user.email : on ? "Connected" : "Not connected"}</small>
              </span>
              <Badge tone={on ? "success" : "neutral"}>{on ? "On" : "Off"}</Badge>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** People you've blocked. Unblocking lets them find you and send requests again. */
export function BlockedPeople() {
  const load = useCallback(() => appFetch<BlockedPerson[]>("/api/me/blocks"), []);
  const { data, mutate, error, loading } = useApiData(load, "/api/me/blocks");

  function unblock(person: BlockedPerson) {
    void mutate((current) => current?.filter((item) => item.id !== person.id), () => appFetch(`/api/people/${person.id}/block`, { method: "DELETE" }), { success: `${person.name.split(" ")[0]} is unblocked.` });
  }

  return (
    <Card>
      <CardHeader description="They can't see your posts, send requests or message you. They aren't told." title="Blocked people" />
      {error && <div className="p-5"><ErrorNote message={error} /></div>}
      {loading && !data && <RowsSkeleton label="Loading" rows={2} />}
      {data && data.length === 0 && <p className="flex items-center gap-2 px-5 py-4 text-sm text-(--text-muted)"><Ban size={15} /> You haven&apos;t blocked anyone.</p>}
      {data && data.length > 0 && (
        <ul className="divide-y divide-(--line)">
          {data.map((person) => (
            <li className="flex items-center gap-3 px-5 py-3" key={person.id}>
              <Avatar initials={person.initials} size="sm" url={person.avatarUrl} />
              <strong className="min-w-0 flex-1 truncate text-sm">{person.name}</strong>
              <Button onClick={() => unblock(person)} size="sm" type="button" variant="outline">Unblock</Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Plain advice, and where to go when something feels wrong. */
export function SafetyTips() {
  return (
    <Card className="p-5">
      <h3 className="flex items-center gap-2 font-heading text-lg font-semibold"><LifeBuoy className="text-(--primary-text)" size={18} /> Staying safe</h3>
      <ul className="mt-3 grid gap-2 text-sm text-(--text-muted)">
        <li>• Skill-Verse will never ask for your password in a chat, email or call.</li>
        <li>• Keep swaps in Skill-Verse chat and calls, so there&apos;s a record if you need help.</li>
        <li>• Don&apos;t share bank details or pay anyone for a skill swap. Swaps are always free.</li>
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline"><Link href="/account/support">Report a problem</Link></Button>
      </div>
    </Card>
  );
}
