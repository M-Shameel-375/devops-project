import { loadPeople } from "@/modules/peer-to-peer/server/matching";
import { skillNameMap } from "@/modules/peer-to-peer/server/skills";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SwapBoard, SwapItem, SwapStatus } from "@/modules/peer-to-peer/lib/swaps";
import { openSkillKeys, restartState, type TrackRow } from "./swap-tracks";

type Service = ReturnType<typeof createAdminClient>;

export interface SwapRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_teach_skill_id: string;
  sender_learn_skill_id: string;
  intro_message: string | null;
  status: SwapStatus;
  created_at: string;
  responded_at: string | null;
  cancel_reason: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  paused_at?: string | null;
  paused_by?: string | null;
  restart_requested_by?: string | null;
}

export const SWAP_COLUMNS =
  "id, sender_id, receiver_id, sender_teach_skill_id, sender_learn_skill_id, intro_message, status, created_at, responded_at, cancel_reason, cancelled_by, cancelled_at";
const BOARD_COLUMNS = `${SWAP_COLUMNS}, paused_at, paused_by, resume_requested_at, restart_requested_by, restart_requested_at`;

/** Skill names by ID. They come from a short-lived cache, so most lists skip a database trip. */
export async function skillNames(service: Service, ids: string[]) {
  const names = new Map<string, string>();
  for (const [id, skill] of await skillNameMap(ids)) names.set(id, skill.name);
  return names;
}

/** Everything one person sees about their swaps, sorted into the four tabs. */
export async function loadSwapBoard(userId: string): Promise<SwapBoard> {
  const service = createAdminClient();
  const { data, error } = await service
    .from("swap_requests")
    .select(BOARD_COLUMNS)
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw error;

  const rows = (data ?? []) as SwapRow[];
  const otherIds = rows.map((row) => (row.sender_id === userId ? row.receiver_id : row.sender_id));
  const [people, names, { data: chats }] = await Promise.all([
    loadPeople(service, [...new Set(otherIds)]),
    skillNames(service, rows.flatMap((row) => [row.sender_teach_skill_id, row.sender_learn_skill_id])),
    // One chat per person, shared by every swap with them.
    service.from("chat_conversations").select("id, user_a_id, user_b_id").or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`),
  ]);
  const chatWith = new Map((chats ?? []).map((chat) => [chat.user_a_id === userId ? chat.user_b_id : chat.user_a_id, chat.id as string]));

  const now = Date.now();
  // An ended swap can't come back while the same skills are running again.
  const openKeys = openSkillKeys(rows as unknown as TrackRow[]);
  const board: SwapBoard = { received: [], sent: [], active: [], history: [] };

  for (const row of rows) {
    const sent = row.sender_id === userId;
    const person = people.get(sent ? row.receiver_id : row.sender_id);
    if (!person) continue;

    // The sender never learns a request was ignored. It just stays waiting for them.
    const status: SwapStatus = sent && row.status === "ignored" ? "pending" : row.status;
    const item: SwapItem = {
      id: row.id,
      direction: sent ? "sent" : "received",
      status,
      person,
      // Skills are stored from the sender's side, so the receiver's directions are swapped.
      youTeach: names.get(sent ? row.sender_teach_skill_id : row.sender_learn_skill_id) ?? "Unknown skill",
      youLearn: names.get(sent ? row.sender_learn_skill_id : row.sender_teach_skill_id) ?? "Unknown skill",
      message: row.intro_message ?? "",
      createdAt: row.created_at,
      respondedAt: row.responded_at,
      cancelReason: row.cancel_reason,
      cancelledByYou: row.cancelled_by === userId,
      conversationId: chatWith.get(sent ? row.receiver_id : row.sender_id) ?? null,
      pausedByYou: row.status === "accepted" && row.paused_at ? row.paused_by === userId : null,
      ...restartState(row as unknown as TrackRow, userId, now, openKeys),
    };

    if (status === "accepted") board.active.push(item);
    else if (status === "pending") (sent ? board.sent : board.received).push(item);
    else board.history.push(item);
  }

  return board;
}
