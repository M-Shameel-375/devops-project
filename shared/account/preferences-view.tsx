"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useCallback, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import type { PreferencesInput } from "@/shared/account/schemas";
import { Card, CardHeader, PageHeader } from "@/shared/ui/page-parts";
import { ToggleRow, errorText } from "./account-fields";
import { ChatPrefsCard, MotionCard } from "./preferences-cards";

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const TIME_ZONES = ["UTC", "Asia/Karachi", "Asia/Dubai", "Asia/Riyadh", "Asia/Kolkata", "Asia/Singapore", "Europe/London", "Europe/Berlin", "America/New_York", "America/Chicago", "America/Los_Angeles", "Australia/Sydney"];

const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "";
  }
};

const subscribeNever = () => () => undefined;

export function PreferencesView() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const load = useCallback(() => appFetch<PreferencesInput>("/api/me/preferences"), []);
  const { data, setData, error, loading } = useApiData(load, "/api/me/preferences");

  async function save(change: Partial<PreferencesInput>) {
    if (!data) return;

    const previous = data;
    const next = { ...data, ...change };

    setData(next);
    try {
      await appFetch("/api/me/preferences", { method: "PATCH", body: next });
    } catch (saveError) {
      setData(previous);
      toast.error(errorText(saveError));
    }
  }

  const here = mounted ? deviceZone() : "";
  const zones = [...new Set([...(data ? [data.timezone] : []), ...(here ? [here] : []), ...TIME_ZONES])];

  return (
    <>
      <PageHeader description="Changes save straight away." title="Preferences" />

      <div className="grid max-w-3xl gap-4">
        <Card>
          <CardHeader description="Saved on this device" title="Appearance" />
          <div className="grid gap-4 p-5">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Appearance">
              {MODES.map(({ value, label, icon: Icon }) => {
                const active = mounted && theme === value;

                return (
                  <button
                    aria-checked={active}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border py-3 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
                      active ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line-strong) text-(--text-muted) hover:bg-(--surface-2) hover:text-(--text)",
                    )}
                    key={value}
                    onClick={() => setTheme(value)}
                    role="radio"
                    type="button"
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {error && <ErrorNote message={error} />}
        {loading && !data && (
          <Card>
            <RowsSkeleton label="Loading preferences" rows={4} />
          </Card>
        )}

        {data && (
          <>
            <Card>
              <CardHeader title="Notifications" />
              <div className="divide-y divide-(--line)">
                <ToggleRow checked={data.emailNotifications} onChange={(emailNotifications) => void save({ emailNotifications })} text="Swap requests and important updates" title="Email" />
                <ToggleRow checked={data.inappNotifications} onChange={(inappNotifications) => void save({ inappNotifications })} text="The bell at the top of the page" title="In the app" />
              </div>
            </Card>

            <Card>
              <CardHeader title="Privacy" />
              <div className="divide-y divide-(--line)">
                <ToggleRow checked={data.profileVisibility === "public"} onChange={(checked) => void save({ profileVisibility: checked ? "public" : "private" })} text="Let other people find and open your profile" title="Public profile" />
                <ToggleRow checked={data.showOnlineStatus} onChange={(showOnlineStatus) => void save({ showOnlineStatus })} text="Show others when you're active" title="Online status" />
              </div>
            </Card>

            <ChatPrefsCard />
            <MotionCard />

            <Card>
              <CardHeader description="Used to show session times" title="Time zone" />
              <div className="grid gap-2 p-5">
                <Select ariaLabel="Time zone" onChange={(timezone) => void save({ timezone })} options={zones.map((zone) => ({ value: zone, label: zone.replace(/_/g, " ") }))} value={data.timezone} />
                {here && here !== data.timezone && (
                  <button className="w-fit text-[13px] font-semibold text-(--primary-text) hover:underline" onClick={() => void save({ timezone: here })} type="button">
                    Use this device&apos;s time zone ({here.replace(/_/g, " ")})
                  </button>
                )}
              </div>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
