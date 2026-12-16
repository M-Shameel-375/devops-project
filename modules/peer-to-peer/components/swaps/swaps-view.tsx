"use client";

import { ArrowLeftRight, History, Inbox, Search, Send } from "lucide-react";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { applySwapAction, type SwapAction, type SwapBoard, type SwapItem } from "@/modules/peer-to-peer/lib/swaps";
import { doneText, offerUndo, sendSwapAction } from "./swap-actions";
import { PageTitle, Panel } from "@/shared/ui/page-parts";
import { SWAP_COLUMNS, SwapRow, type SwapTab } from "./swap-row";

type Tab = SwapTab;

const TABS: { id: Tab; label: string; icon: typeof Inbox; empty: string }[] = [
  { id: "received", label: "Received", icon: Inbox, empty: "When someone wants to swap with you, it shows here." },
  { id: "sent", label: "Sent", icon: Send, empty: "Requests you send wait here until they're answered." },
  { id: "active", label: "Active", icon: ArrowLeftRight, empty: "Accepted swaps show here. Find a match to start one." },
  { id: "history", label: "History", icon: History, empty: "Declined, ignored and cancelled swaps are kept here." },
];

export function SwapsView({ initialTab }: { initialTab?: string }) {
  const load = useCallback(() => appFetch<SwapBoard>("/api/swaps"), []);
  const { data, mutate, error, loading } = useApiData(load, "/api/swaps");
  const [tab, setTab] = useState<Tab>(TABS.some((item) => item.id === initialTab) ? (initialTab as Tab) : "received");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);

  async function run(item: SwapItem, action: SwapAction, reason?: string) {
    const first = item.person.name.split(" ")[0];
    const endingRunning = action === "cancel" && item.status === "accepted";
    if (action === "accept" || action === "accept-restart" || action === "undo-cancel") setTab("active");
    // The card moves at once. The server's reply (with the new chat) arrives a moment later.
    const done = await mutate((board) => applySwapAction(board, item, action), () => sendSwapAction(item.id, action, reason).then(() => true), { success: endingRunning ? undefined : doneText(action, first, false), reloadAfter: true });
    // Ending a running swap by mistake can be undone for a few seconds.
    if (done && endingRunning) offerUndo(item.id, first);
  }

  function handleAction(item: SwapItem, action: SwapAction) {
    const first = item.person.name.split(" ")[0];

    if (action === "cancel") {
      const active = item.status === "accepted";
      setConfirm({
        title: active ? `End your ${item.youTeach} ⇄ ${item.youLearn} swap with ${first}?` : `Withdraw your request to ${first}?`,
        description: active ? `${first} will be told and upcoming sessions in it are cancelled. You can undo for a few seconds, or ask to restart it within 7 days. To take a break instead, pause it.` : "They won't be able to accept it anymore.",
        confirmLabel: active ? "End swap" : "Withdraw request",
        danger: true,
        reason: active ? "optional" : undefined,
        onConfirm: (reason) => run(item, "cancel", reason || undefined),
      });
      return;
    }

    if (action === "reject") {
      setConfirm({
        title: `Decline ${first}'s request?`,
        description: `${first} will be told that you declined.`,
        confirmLabel: "Decline",
        danger: true,
        onConfirm: () => run(item, "reject"),
      });
      return;
    }

    void run(item, action);
  }

  const items = data?.[tab] ?? [];
  const current = TABS.find((item) => item.id === tab)!;

  return (
    <>
      <PageTitle
        actions={
          <Button asChild>
            <Link href="/matches"><Search size={16} /> Find matches</Link>
          </Button>
        }
        description="Requests you've sent and received, and the swaps you're in."
        phoneActions={false}
        title="Swap requests"
      />

      <div aria-label="Swap lists" className="mb-4 flex max-w-full gap-1.5 overflow-x-auto [scrollbar-width:none]" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => {
          const count = data?.[id].length ?? 0;
          const active = tab === id;

          return (
            <button
              aria-selected={active}
              className={cn("relative inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)", active ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm)" : "border-(--line) bg-(--surface) text-(--text-muted) hover:border-(--line-strong) hover:text-(--text)")}
              key={id}
              onClick={() => setTab(id)}
              role="tab"
              type="button"
            >
              <Icon className="relative" size={16} />
              <span className="relative">{label}</span>
              {count > 0 && id !== "history" && (
                <span className={cn("relative grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums", active ? "bg-white/20 text-(--on-primary)" : id === "received" ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--surface-3) text-(--text-muted)")}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {error && <ErrorNote message={error} />}
      {loading && !data && <Panel><RowsSkeleton label="Loading swaps" rows={5} /></Panel>}

      {data && items.length === 0 && (
        <Panel><EmptyState icon={current.icon} text={current.empty} title={`No ${current.label.toLowerCase()} swaps`} /></Panel>
      )}

      {items.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)">
          <div className={cn("hidden bg-(--primary-soft) px-5 py-3 text-xs font-semibold tracking-wider text-(--on-primary-soft) uppercase lg:grid lg:gap-6", SWAP_COLUMNS)}>
            <span>Partner</span><span>Skill exchange</span><span>Status</span><span>Actions</span>
          </div>
          <ul>
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <SwapRow item={item} key={item.id} onAction={handleAction} onOpenPerson={() => setPersonId(item.person.id)} tab={tab} />
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
      <PersonDrawer onClose={() => setPersonId(null)} onRequest={() => setPersonId(null)} personId={personId} />
    </>
  );
}
