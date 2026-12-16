"use client";

import { ArrowLeftRight, CalendarCheck2, Plus, Search, Star, Users } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { firstName, hours, type Overview } from "./overview";
import { useAppUser } from "@/shared/auth/app-user-context";
import { PageTitle, StatTile } from "@/shared/ui/page-parts";
import { ActivityChart } from "./activity-chart";
import { GiveAndTake, MySkillsTable, ProgressPanel, SetupPanel, UpNext } from "./dashboard-panels";

const today = () => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

/** The dashboard: your numbers, activity, next sessions, skills and progress. */
export function DashboardView() {
  const user = useAppUser();
  const load = useCallback(() => appFetch<Overview>("/api/me/overview"), []);
  const { data, error } = useApiData(load, "/api/me/overview");

  return (
    <>
      <PageTitle
        actions={
          <>
            <Button asChild variant="outline"><Link href="/skills/new"><Plus size={16} /> Add a skill</Link></Button>
            <Button asChild><Link href="/matches"><Search size={16} /> Find matches</Link></Button>
          </>
        }
        description="A little teaching. A little learning. A lot of possibility."
        eyebrow={data ? today() : " "}
        title={`Welcome back, ${firstName(user.name)}`}
      />

      {error && <ErrorNote message={error} />}
      {!data && !error && <RowsSkeleton label="Loading your dashboard" rows={6} />}

      {data && (
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatTile href="/swaps" icon={ArrowLeftRight} label="Active swaps" note={data.totals.pendingRequests ? `${data.totals.pendingRequests} waiting for your reply` : "Swaps you're in now"} value={data.totals.activeSwaps} />
            <StatTile href="/sessions" icon={CalendarCheck2} label="Sessions done" note={`${hours(data.totals.taughtMinutes + data.totals.learnedMinutes)} of learning together`} value={data.totals.completedSessions} />
            <StatTile href={user.username ? `/people/${user.username}#reviews` : "/account/profile"} icon={Star} label="Reviews" note={data.totals.reviews ? `${data.totals.rating.toFixed(1)} average rating` : "No reviews yet"} value={data.totals.reviews} />
            <StatTile href="/matches" icon={Users} label="Want your skills" note="People learning what you teach" value={data.totals.demand} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="grid min-w-0 content-start gap-5">
              <ActivityChart weeks={data.weeks} />
              <MySkillsTable listings={data.listings} />
            </div>
            <div className="grid content-start gap-5">
              <SetupPanel checklist={data.checklist} />
              <UpNext upcoming={data.upcoming} />
              <ProgressPanel totals={data.totals} />
              <GiveAndTake totals={data.totals} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
