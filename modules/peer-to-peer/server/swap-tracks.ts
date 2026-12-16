import { createAdminClient } from "@/lib/supabase/admin";
import { RESTART_WINDOW_MS, UNDO_CANCEL_MS, type RestartState, type SwapTrack } from "@/modules/peer-to-peer/lib/swaps";
import { skillNames } from "./swap-requests";

/**
 * Two people can run several skill swaps at once. Each swap keeps its own goals, sessions
 * and review; they all share one chat. The chat points at one accepted swap (its "anchor"),
 * which keeps it open for messages while any swap between them is still running.
 */

type Service = ReturnType<typeof createAdminClient>;

export const TRACK_COLUMNS =
  "id, sender_id, receiver_id, sender_teach_skill_id, sender_learn_skill_id, status, created_at, responded_at, cancelled_by, cancelled_at, paused_at, paused_by, resume_requested_at, restart_requested_by, restart_requested_at";

export interface TrackRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_teach_skill_id: string;
  sender_learn_skill_id: string;
  status: string;
  created_at: string;
  responded_at: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  paused_at: string | null;
  paused_by: string | null;
  resume_requested_at: string | null;
  restart_requested_by: string | null;
  restart_requested_at: string | null;
}

const pairFilter = (a: string, b: string) => `and(sender_id.eq.${a},receiver_id.eq.${b}),and(sender_id.eq.${b},receiver_id.eq.${a})`;

/** Every swap between two people, newest first. */
export async function pairSwaps(service: Service, a: string, b: string) {
  const { data, error } = await service.from("swap_requests").select(TRACK_COLUMNS).or(pairFilter(a, b)).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as TrackRow[];
}

/** The one chat between two people, if they have one. */
export async function chatForPair(service: Service, a: string, b: string) {
  const { data } = await service
    .from("chat_conversations")
    .select("id, swap_request_id")
    .or(`and(user_a_id.eq.${a},user_b_id.eq.${b}),and(user_a_id.eq.${b},user_b_id.eq.${a})`)
    .limit(1)
    .maybeSingle();
  return (data as { id: string; swap_request_id: string | null } | null) ?? null;
}

/**
 * Points the chat at a running swap, so it stays open while any swap between the two is accepted.
 * When none is left, the chat keeps its last swap and becomes read only.
 */
export async function reanchorChat(service: Service, a: string, b: string, prefer?: string) {
  const chat = await chatForPair(service, a, b);
  if (!chat) return null;
  const swaps = await pairSwaps(service, a, b);
  const accepted = swaps.filter((row) => row.status === "accepted");
  const current = swaps.find((row) => row.id === chat.swap_request_id);
  const next = (prefer && accepted.find((row) => row.id === prefer)) || (current?.status === "accepted" ? current : accepted[0]);
  if (next && next.id !== chat.swap_request_id) await service.from("chat_conversations").update({ swap_request_id: next.id }).eq("id", chat.id);
  return chat.id;
}

/** A message in the chat about a swap change, like "Abrar paused Python ⇄ Android". */
export async function postPairNotice(service: Service, a: string, b: string, senderId: string, content: string) {
  const chat = await chatForPair(service, a, b);
  if (!chat) return;
  const { data } = await service
    .from("chat_messages")
    .insert({ conversation_id: chat.id, sender_id: senderId, message_type: "system", content, is_ai: false, is_flagged: false })
    .select("created_at")
    .single();
  if (data) await service.from("chat_conversations").update({ last_message_at: data.created_at }).eq("id", chat.id);
}

/** The same two people and the same skills, whichever of them sent the request. */
export function skillKey(row: Pick<TrackRow, "sender_id" | "receiver_id" | "sender_teach_skill_id" | "sender_learn_skill_id">) {
  const senderFirst = row.sender_id < row.receiver_id;
  const [first, second] = senderFirst ? [row.sender_id, row.receiver_id] : [row.receiver_id, row.sender_id];
  const firstTeaches = senderFirst ? row.sender_teach_skill_id : row.sender_learn_skill_id;
  const firstLearns = senderFirst ? row.sender_learn_skill_id : row.sender_teach_skill_id;
  return `${first}|${second}|${firstTeaches}|${firstLearns}`;
}

/** Skill pairs that already have a request or swap open, so an ended copy of them can't come back. */
export function openSkillKeys(rows: TrackRow[]) {
  return new Set(rows.filter((row) => row.status === "pending" || row.status === "accepted" || row.status === "ignored").map(skillKey));
}

/**
 * Whether this ended swap can be undone, or restarted, and who asked.
 * Not when an admin ended it, when it never started, or when the same skills are running again.
 */
export function restartState(row: TrackRow, userId: string, now = Date.now(), openKeys?: Set<string>): { canUndo: boolean; restart: RestartState } {
  const endedByThem = row.cancelled_by === row.sender_id || row.cancelled_by === row.receiver_id;
  if (row.status !== "cancelled" || !row.cancelled_at || !row.responded_at || !endedByThem || openKeys?.has(skillKey(row))) return { canUndo: false, restart: "none" };
  const since = now - Date.parse(row.cancelled_at);
  const canUndo = row.cancelled_by === userId && since <= UNDO_CANCEL_MS;
  if (since > RESTART_WINDOW_MS) return { canUndo, restart: "none" };
  const restart: RestartState = !row.restart_requested_by ? "can-ask" : row.restart_requested_by === userId ? "asked-by-you" : "asked-by-them";
  return { canUndo, restart };
}

/** Each swap with this person as this user sees it: running, paused, waiting, or recently ended. */
export async function loadTracks(service: Service, userId: string, otherId: string, rows?: TrackRow[]): Promise<SwapTrack[]> {
  const swaps = rows ?? (await pairSwaps(service, userId, otherId));
  const now = Date.now();
  const openKeys = openSkillKeys(swaps);
  // Only the newest ended swap for each skill pair is offered back.
  const seenEnded = new Set<string>();
  const shown = swaps.filter((row) => {
    if (row.status === "accepted" || row.status === "pending" || (row.status === "ignored" && row.sender_id === userId)) return true;
    if (restartState(row, userId, now, openKeys).restart === "none" || seenEnded.has(skillKey(row))) return false;
    seenEnded.add(skillKey(row));
    return true;
  });
  const names = await skillNames(service, shown.flatMap((row) => [row.sender_teach_skill_id, row.sender_learn_skill_id]));

  return shown.map((row) => {
    const sent = row.sender_id === userId;
    const { canUndo, restart } = restartState(row, userId, now, openKeys);
    const state: SwapTrack["state"] = row.status === "accepted" ? (row.paused_at ? "paused" : "active") : row.status === "cancelled" ? "ended" : "pending";
    return {
      id: row.id,
      youTeach: names.get(sent ? row.sender_teach_skill_id : row.sender_learn_skill_id) ?? "Unknown skill",
      youLearn: names.get(sent ? row.sender_learn_skill_id : row.sender_teach_skill_id) ?? "Unknown skill",
      state,
      byYou: state === "paused" ? row.paused_by === userId : sent,
      endedByYou: row.cancelled_by === userId,
      resumeAsked: Boolean(row.resume_requested_at),
      restart,
      canUndo,
      endedAt: row.cancelled_at,
    };
  });
}
