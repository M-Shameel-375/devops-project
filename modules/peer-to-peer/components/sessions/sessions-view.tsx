"use client";

import { ArrowLeftRight, CalendarCheck2, CalendarClock, CheckCircle2, Clock3, Plus } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Drawer } from "@/components/app-ui/drawer";
import { Modal } from "@/components/app-ui/modal";
import { EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { type SessionItem, type SessionsPayload } from "@/shared/video-call/types";
import { Card, FilterTabs, PageHeader, StatCard } from "@/shared/ui/page-parts";
import { TABS, Tab, dayHeading, dayKey, endOf, first, roomUrl, startOf, useTicking } from "./session-helpers";
import { NextSessionCard, SessionRow, WeekStrip } from "./session-cards";
import { SessionDetails } from "./session-details";
import { ScheduleForm, ScheduleValues } from "./schedule-session-form";

export function SessionsView() {
  const now = useTicking(1000);
  const load = useCallback(() => appFetch<SessionsPayload>("/api/sessions"), []);
  const { data, mutate, error, loading, reload } = useApiData(load, "/api/sessions");
  const [tab, setTab] = useState<Tab>("Upcoming");
  const [day, setDay] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState<{ session: SessionItem | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  if (!data) {
    return (
      <>
        <PageHeader description="Plan, join and look back on your swap sessions." title="Sessions" />
        {error ? <ErrorNote message={error} /> : loading && <Card><RowsSkeleton label="Loading sessions" rows={5} /></Card>}
      </>
    );
  }

  const list = data.sessions;
  const upcoming = list.filter((session) => (session.status === "confirmed" || session.status === "proposed") && now < endOf(session)).sort((a, b) => startOf(a) - startOf(b));
  const needsReply = upcoming.filter((session) => session.open && session.status === "proposed" && !session.proposedByMe);
  const past = list.filter((session) => session.status === "completed" || (session.status === "confirmed" && now >= endOf(session))).sort((a, b) => startOf(b) - startOf(a));
  const cancelled = list.filter((session) => session.status === "cancelled" || session.status === "declined").sort((a, b) => startOf(b) - startOf(a));
  const next = upcoming.find((session) => session.status === "confirmed");
  const weekEnd = now + 7 * 86_400_000;
  const hoursThisWeek = upcoming.filter((session) => session.status === "confirmed" && startOf(session) < weekEnd).reduce((sum, session) => sum + session.minutes, 0) / 60;
  const completed = list.filter((session) => session.status === "completed").length;
  const due = past.length;
  const attendance = due ? Math.round((completed / due) * 100) : 100;

  const shown = (tab === "Upcoming" ? upcoming : tab === "Needs reply" ? needsReply : tab === "Past" ? past : cancelled).filter((session) => !day || dayKey(startOf(session)) === day);
  const groups = shown.reduce<{ key: string; label: string; items: SessionItem[] }[]>((all, session) => {
    const key = dayKey(startOf(session));
    const group = all.find((item) => item.key === key);
    if (group) group.items.push(session);
    else all.push({ key, label: dayHeading(startOf(session), now), items: [session] });
    return all;
  }, []);
  const open = list.find((session) => session.id === openId) ?? null;

  /** Changes one session on screen at once, then saves it. */
  function changeSession(session: SessionItem, change: Partial<SessionItem>, request: () => Promise<unknown>, success: string) {
    return mutate(
      (payload) => ({ ...payload, sessions: payload.sessions.map((item) => (item.id === session.id ? { ...item, ...change } : item)) }),
      request,
      { success },
    );
  }

  const meetingAction = (session: SessionItem, action: "accept" | "decline" | "cancel") =>
    appFetch(roomUrl(session), { method: "PATCH", body: { kind: "meeting", meetingId: session.id, action } });

  function respond(session: SessionItem, accept: boolean) {
    void changeSession(session, { status: accept ? "confirmed" : "declined" }, () => meetingAction(session, accept ? "accept" : "decline"), accept ? `Session with ${first(session.partner.name)} confirmed.` : "Session declined.");
  }

  function cancel(session: SessionItem) {
    setConfirm({
      title: "Cancel this session?",
      description: `${first(session.partner.name)} is told in your swap chat. You can book another time later.`,
      confirmLabel: "Cancel session",
      danger: true,
      onConfirm: () => {
        setOpenId(null);
        void changeSession(session, { status: "cancelled" }, () => meetingAction(session, "cancel"), "Session cancelled.");
      },
    });
  }

  async function schedule(values: ScheduleValues) {
    const existing = scheduling?.session;
    await appFetch(`/api/chat/${values.conversationId}/room?swap=${values.swapRequestId}`, {
      method: "POST",
      body: { kind: "meeting", teacher: values.teacher, topic: values.topic, startsAt: values.startsAt, minutes: values.minutes, ...(values.note && { note: values.note }) },
    });
    // Moving a session: the new time is proposed, then the old one is cancelled.
    if (existing) await meetingAction(existing, "cancel").catch(() => undefined);
    toast.success(existing ? "New time sent." : "Proposal sent. Your partner can accept it in the chat or here.");
    setScheduling(null);
    setOpenId(null);
    setTab("Upcoming");
    await reload();
  }

  function toggleGoal(session: SessionItem, goalId: string, done: boolean) {
    const goals = session.goals.map((goal) => (goal.id === goalId ? { ...goal, done } : goal));
    void changeSession(session, { goals }, () => appFetch(roomUrl(session), { method: "PATCH", body: { kind: "goal", goalId, done } }), done ? "Goal done." : "Goal reopened.");
  }

  const tabValue = tab === "Needs reply" && needsReply.length ? (`Needs reply (${needsReply.length})` as Tab) : tab;
  const tabLabels = TABS.map((name) => (name === "Needs reply" && needsReply.length ? (`Needs reply (${needsReply.length})` as Tab) : name));

  return (
    <>
      <PageHeader
        actions={<Button onClick={() => setScheduling({ session: null })} type="button"><Plus size={16} /> Schedule a session</Button>}
        description="Plan, join and look back on your swap sessions."
        title="Sessions"
      />

      <div className="grid gap-4">
        {next && <NextSessionCard now={now} onOpen={() => setOpenId(next.id)} session={next} />}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          <StatCard icon={CalendarCheck2} label="Upcoming" note={`${needsReply.length} waiting for your reply`} value={upcoming.length} />
          <StatCard icon={Clock3} label="Booked this week" note="Hours of confirmed sessions" value={Math.round(hoursThisWeek * 10) / 10} />
          <StatCard icon={CheckCircle2} label="Completed" note="Sessions marked complete" value={completed} />
          <StatCard icon={ArrowLeftRight} label="Attendance" note="Percent of past sessions completed" value={attendance} />
        </div>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">The next 7 days</h2>
            {day && <Button onClick={() => setDay(null)} size="xs" type="button" variant="ghost">Show all days</Button>}
          </div>
          <WeekStrip now={now} onSelect={(value) => { setDay(value); setTab("Upcoming"); }} selected={day} sessions={upcoming} />
        </Card>

        <FilterTabs id="sessions" label="Which sessions" onChange={(value) => setTab((value.startsWith("Needs reply") ? "Needs reply" : value) as Tab)} tabs={tabLabels} value={tabValue} />

        {groups.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarClock}
              text={tab === "Needs reply" ? "You're all caught up." : tab === "Past" ? "Finished sessions show here." : tab === "Cancelled" ? "Nothing cancelled or declined." : "Propose a time here, or from a swap chat."}
              title={day ? "Nothing on this day" : tab === "Upcoming" ? "No sessions booked" : `No ${tab.toLowerCase()} sessions`}
            />
          </Card>
        ) : (
          <div className="grid gap-5">
            {groups.map((group) => (
              <section key={group.key}>
                <h3 className="mb-2 text-[13px] font-semibold tracking-wide text-(--text-subtle) uppercase">{group.label}</h3>
                <ul className="grid gap-2">
                  <AnimatePresence initial={false}>
                    {group.items.map((session) => (
                      <SessionRow key={session.id} now={now} onOpen={() => setOpenId(session.id)} onRespond={(accept) => respond(session, accept)} session={session} />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <Drawer label="Session details" onClose={() => setOpenId(null)} open={Boolean(open)}>
        {open && (
          <SessionDetails
            now={now}
            onCancel={() => cancel(open)}
            onReschedule={() => setScheduling({ session: open })}
            onRespond={(accept) => respond(open, accept)}
            onToggleGoal={(goalId, done) => toggleGoal(open, goalId, done)}
            session={open}
          />
        )}
      </Drawer>

      <Modal description={scheduling?.session ? "Your partner gets the new time to accept." : "Your partner can accept or decline it."} wide onClose={() => setScheduling(null)} open={Boolean(scheduling)} title={scheduling?.session ? "Reschedule" : "Schedule a session"}>
        {scheduling && <ScheduleForm initial={scheduling.session} onClose={() => setScheduling(null)} onSubmit={schedule} partners={data.partners} />}
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
