import { MAX_PINNED, lastMessageOf, toChatMessage, type ChatMessage, type ChatState, type ConversationSummary, type MessageReaction, type MessageRow } from "@/shared/chat/chat";
import { skillNames } from "@/modules/peer-to-peer/server/swap-requests";
import { loadPeople } from "@/modules/peer-to-peer/server/matching";
import { lastMessages } from "@/modules/peer-to-peer/server/chat-list-queries";
import { createAdminClient } from "@/lib/supabase/admin";

type Service = ReturnType<typeof createAdminClient>;

export interface ConversationRow {
  id: string;
  user_a_id: string;
  user_b_id: string;
  swap_request_id: string | null;
  locked_at: string | null;
  lock_reason: string | null;
  created_at: string;
  last_message_at: string | null;
}

export { toChatMessage, type MessageRow };

export const CONVERSATION_COLUMNS = "id, user_a_id, user_b_id, swap_request_id, locked_at, lock_reason, created_at, last_message_at";
export const MESSAGE_COLUMNS = "id, conversation_id, sender_id, content, message_type, media_url, created_at, delivered_at, read_at, deleted_at, reply_to_id, edited_at, pinned_at, is_ai, ai_prompt";

export const otherParty = (conversation: ConversationRow, userId: string) => (conversation.user_a_id === userId ? conversation.user_b_id : conversation.user_a_id);

/** Loads a conversation only if this user is one of its two people. */
export async function conversationFor(service: Service, conversationId: string, userId: string) {
  const { data } = await service
    .from("chat_conversations")
    .select(CONVERSATION_COLUMNS)
    .eq("id", conversationId)
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .maybeSingle();

  return (data as ConversationRow | null) ?? null;
}

/** Whether new messages are allowed, and if not, why. */
export async function chatStates(service: Service, conversations: ConversationRow[], userId: string) {
  const states = new Map<string, ChatState>();
  if (conversations.length === 0) return states;

  const swapIds = conversations.map((item) => item.swap_request_id).filter(Boolean) as string[];

  const [{ data: swaps }, { data: blocks }] = await Promise.all([
    swapIds.length ? service.from("swap_requests").select("id, status").in("id", swapIds) : Promise.resolve({ data: [] as { id: string; status: string }[] }),
    service.from("blocks").select("blocker_id, blocked_user_id").or(`blocker_id.eq.${userId},blocked_user_id.eq.${userId}`),
  ]);

  const accepted = new Set((swaps ?? []).filter((swap) => swap.status === "accepted").map((swap) => swap.id));

  for (const conversation of conversations) {
    const other = otherParty(conversation, userId);
    const blockedByMe = (blocks ?? []).some((row) => row.blocker_id === userId && row.blocked_user_id === other);
    const blockedMe = (blocks ?? []).some((row) => row.blocker_id === other && row.blocked_user_id === userId);

    states.set(
      conversation.id,
      blockedByMe ? "blocked_by_you"
        : blockedMe ? "blocked_you"
          : conversation.locked_at ? "locked"
            : !conversation.swap_request_id || !accepted.has(conversation.swap_request_id) ? "ended"
              : "open",
    );
  }

  return states;
}

/** Everything the list needs: the person, the swap, the last message and unread count. */
export async function summarizeConversations(service: Service, conversations: ConversationRow[], userId: string): Promise<ConversationSummary[]> {
  if (conversations.length === 0) return [];

  const ids = conversations.map((item) => item.id);
  const swapIds = conversations.map((item) => item.swap_request_id).filter(Boolean) as string[];

  const [people, states, { data: swaps }, { data: unread }, latest] = await Promise.all([
    loadPeople(service, conversations.map((item) => otherParty(item, userId))),
    chatStates(service, conversations, userId),
    swapIds.length
      ? service.from("swap_requests").select("id, sender_id, sender_teach_skill_id, sender_learn_skill_id").in("id", swapIds)
      : Promise.resolve({ data: [] as { id: string; sender_id: string; sender_teach_skill_id: string; sender_learn_skill_id: string }[] }),
    service.from("chat_messages").select("conversation_id").in("conversation_id", ids).neq("sender_id", userId).is("read_at", null).is("deleted_at", null),
    lastMessages(service, ids, MESSAGE_COLUMNS),
  ]);

  const names = await skillNames(service, (swaps ?? []).flatMap((swap) => [swap.sender_teach_skill_id, swap.sender_learn_skill_id]));

  return conversations.flatMap((conversation): ConversationSummary[] => {
    const person = people.get(otherParty(conversation, userId));
    if (!person) return [];

    const swap = (swaps ?? []).find((item) => item.id === conversation.swap_request_id);
    const sent = swap?.sender_id === userId;
    const last = latest.get(conversation.id) ?? null;

    return [{
      id: conversation.id,
      swapRequestId: conversation.swap_request_id,
      person,
      youTeach: swap ? names.get(sent ? swap.sender_teach_skill_id : swap.sender_learn_skill_id) ?? null : null,
      youLearn: swap ? names.get(sent ? swap.sender_learn_skill_id : swap.sender_teach_skill_id) ?? null : null,
      state: states.get(conversation.id) ?? "ended",
      lockReason: conversation.lock_reason,
      unread: (unread ?? []).filter((row) => row.conversation_id === conversation.id).length,
      lastMessage: last ? lastMessageOf(toChatMessage(last, userId)) : null,
      createdAt: conversation.created_at,
    }];
  });
}

/** Which of these messages this person deleted for themselves only. */
export async function hiddenFor(service: Service, userId: string, messageIds: string[]) {
  if (messageIds.length === 0) return new Set<string>();
  const { data } = await service.from("chat_message_hides").select("message_id").eq("user_id", userId).in("message_id", messageIds);
  return new Set((data ?? []).map((row) => row.message_id as string));
}

/** Marks the other person's messages as delivered, and optionally as read. */
export async function markReceipts(service: Service, conversationIds: string[], userId: string, read: boolean) {
  if (conversationIds.length === 0) return;

  const now = new Date().toISOString();
  await Promise.all([
    service.from("chat_messages").update({ delivered_at: now }).in("conversation_id", conversationIds).neq("sender_id", userId).is("delivered_at", null),
    read && service.from("chat_messages").update({ read_at: now }).in("conversation_id", conversationIds).neq("sender_id", userId).is("read_at", null),
  ]);
}

/**
 * Turns rows into messages with their reactions and this person's stars.
 * Both lookups run side by side, one query each for the whole page.
 */
export async function withExtras(service: Service, rows: MessageRow[], userId: string): Promise<ChatMessage[]> {
  const ids = rows.filter((row) => !row.deleted_at).map((row) => row.id);
  const [reactions, stars] = ids.length
    ? await Promise.all([
        service.from("chat_message_reactions").select("message_id, user_id, emoji").in("message_id", ids),
        service.from("chat_message_stars").select("message_id").eq("user_id", userId).in("message_id", ids),
      ])
    : [{ data: [] }, { data: [] }];

  const byMessage = new Map<string, MessageReaction[]>();
  for (const row of (reactions.data ?? []) as { message_id: string; user_id: string; emoji: string }[]) {
    const list = byMessage.get(row.message_id) ?? [];
    const entry = list.find((item) => item.emoji === row.emoji);
    if (entry) {
      entry.count += 1;
      entry.mine ||= row.user_id === userId;
    } else list.push({ emoji: row.emoji, count: 1, mine: row.user_id === userId });
    byMessage.set(row.message_id, list);
  }
  const starred = new Set(((stars.data ?? []) as { message_id: string }[]).map((row) => row.message_id));

  return rows.map((row) => ({ ...toChatMessage(row, userId), reactions: byMessage.get(row.id) ?? [], starred: starred.has(row.id) }));
}

/** The conversation's pinned messages, newest pin first. */
export async function pinnedMessages(service: Service, conversationId: string, userId: string) {
  const { data } = await service
    .from("chat_messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .not("pinned_at", "is", null)
    .is("deleted_at", null)
    .order("pinned_at", { ascending: false })
    .limit(MAX_PINNED);
  return withExtras(service, (data ?? []) as MessageRow[], userId);
}
