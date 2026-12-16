/** Shapes and labels for the swap flow, shared by the API routes and the UI. */

import type { PostLanguage, SessionFormat, SkillAvailability, SkillLevel, SkillName, SkillType } from "@/modules/peer-to-peer/lib/skills";

import type { PersonSummary } from "@/shared/people/types";
import type { PortfolioItem, ProfileLink } from "@/shared/account/portfolio";

export type { PersonSummary };

export interface SkillRef {
  skillId: string;
  name: string;
  category: string;
  level: SkillLevel;
  availability: SkillAvailability[];
}

/** Where two people stand with each other right now. */
export type PairStatus = "none" | "sent" | "received" | "active";

export type MatchTier = "full" | "partial";

export interface MatchReason {
  label: string;
  /** 0 to 100. */
  value: number;
  /** Share of the total score, 0 to 1. */
  weight: number;
}

export interface SwapMatch {
  person: PersonSummary;
  tier: MatchTier;
  /** Skills you teach that they want to learn. */
  youTeach: SkillRef[];
  /** Skills they teach that you want to learn. */
  youLearn: SkillRef[];
  /** 0 to 100, made only from the parts listed in `reasons`. */
  score: number;
  /** What the score is made of, each 0 to 100, with its weight. */
  reasons: MatchReason[];
  pairStatus: PairStatus;
  /** True when the match depends on an "open to anything" offer. */
  viaOpen: boolean;
}

/** One live post, as other members see it. */
export interface PostSummary {
  listingId: string;
  type: SkillType;
  skill: SkillRef;
  exchange: SkillName[];
  openToAny: boolean;
  languages: PostLanguage[];
  sessionMinutes: number;
}

export interface ExploreItem extends PostSummary {
  description: string;
  years: number | null;
  format: SessionFormat;
  createdAt: string;
  person: PersonSummary;
}

/** One live post on its own page: the post, who posted it, and their other posts. */
export interface ListingDetail {
  item: ExploreItem;
  bio: string;
  views: number;
  pairStatus: PairStatus;
  /** Set when you two have an accepted swap, so you can jump to the chat. */
  conversationId: string | null;
  /** True when this is your own post. */
  mine: boolean;
  morePosts: ProfilePost[];
}

export interface ProfilePost extends PostSummary {
  description: string;
  years: number | null;
  format: SessionFormat;
  createdAt: string;
}

export interface ProfileReview {
  stars: number;
  body: string | null;
  createdAt: string;
  reviewer: { name: string; initials: string; avatarUrl: string | null };
}

export interface PersonProfile {
  person: PersonSummary;
  bio: string;
  bannerUrl: string | null;
  links: ProfileLink[];
  portfolio: PortfolioItem[];
  /** Set when they share a public portfolio page. */
  publicPage: boolean;
  username: string;
  joinedAt: string | null;
  stats: { completedSessions: number; avgRating: number; reviewCount: number; activeSwaps: number };
  reviews: ProfileReview[];
  /** When they're usually free, across their posts. */
  availability: string[];
  languages: PostLanguage[];
  /** Set when you two have an accepted swap, so you can jump to the chat. */
  conversationId: string | null;
  posts: ProfilePost[];
  /** Everything they can teach or want, including what their posts offer in exchange. */
  teaches: SkillRef[];
  learns: SkillRef[];
  openToAny: boolean;
  pairStatus: PairStatus;
  blocked: boolean;
}

export type SwapStatus = "pending" | "accepted" | "rejected" | "ignored" | "cancelled";

export interface SwapItem {
  id: string;
  direction: "sent" | "received";
  /** What this person sees. A sender never learns that a request was ignored. */
  status: SwapStatus;
  person: PersonSummary;
  youTeach: string;
  youLearn: string;
  message: string;
  createdAt: string;
  respondedAt: string | null;
  cancelReason: string | null;
  cancelledByYou: boolean;
  /** The chat with this person, once any swap with them was accepted. */
  conversationId: string | null;
  /** Set while an active swap is paused. */
  pausedByYou: boolean | null;
  /** A cancelled swap that can still be restarted, and who asked. */
  restart: RestartState;
  /** You cancelled it a moment ago, so it can still be undone. */
  canUndo: boolean;
}

/** How long after cancelling a swap the person who cancelled can undo it. */
export const UNDO_CANCEL_MS = 30_000;
/** How long after a swap ended either person can ask to restart it. */
export const RESTART_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** How many skill swaps two people can have open at once. */
export const MAX_SWAPS_PER_PAIR = 3;

export type RestartState = "none" | "can-ask" | "asked-by-you" | "asked-by-them";

/** One skill exchange between two people. Several can share one chat, each with its own plan. */
export interface SwapTrack {
  id: string;
  youTeach: string;
  youLearn: string;
  state: "active" | "paused" | "pending" | "ended";
  /** For a pending one: whether you sent it. For a paused one: whether you paused it. */
  byYou: boolean;
  /** For an ended one: whether you ended it. */
  endedByYou: boolean;
  /** The person who didn't pause asked to carry on. */
  resumeAsked: boolean;
  restart: RestartState;
  canUndo: boolean;
  endedAt: string | null;
}

export type SwapAction = "accept" | "reject" | "ignore" | "cancel" | "pause" | "resume" | "ask-resume" | "undo-cancel" | "restart" | "accept-restart" | "decline-restart";

export interface SwapBoard {
  received: SwapItem[];
  sent: SwapItem[];
  active: SwapItem[];
  history: SwapItem[];
}

export const ONLINE_WINDOW_MS = 5 * 60 * 1000;
export const MAX_OPEN_SENT_REQUESTS = 10;
export const MAX_INTRO_LENGTH = 500;

export function relevanceLabel(score: number) {
  if (score >= 60) return { label: "High relevance", tone: "success" as const };
  if (score >= 45) return { label: "Medium relevance", tone: "info" as const };
  return { label: "Low relevance", tone: "neutral" as const };
}

export const SWAP_STATUS_LABELS: Record<SwapStatus, string> = {
  pending: "Waiting for reply",
  accepted: "Active swap",
  rejected: "Declined",
  ignored: "Ignored",
  cancelled: "Cancelled",
};

/** The board as it will look after an action, so the screen can change before the server replies. */
export function applySwapAction(board: SwapBoard, item: SwapItem, action: SwapAction): SwapBoard {
  const now = new Date().toISOString();
  const without = (list: SwapItem[]) => list.filter((row) => row.id !== item.id);
  const next = { received: without(board.received), sent: without(board.sent), active: without(board.active), history: without(board.history) };
  const back = (changes: Partial<SwapItem>, list: keyof SwapBoard) => ({ ...next, [list]: [{ ...item, ...changes }, ...next[list]] });

  switch (action) {
    case "accept":
    case "undo-cancel":
    case "accept-restart":
      return back({ status: "accepted", respondedAt: now, pausedByYou: null, restart: "none", canUndo: false, cancelledByYou: false, cancelReason: null }, "active");
    case "pause":
      return back({ pausedByYou: true }, "active");
    case "resume":
      return back({ pausedByYou: null }, "active");
    case "ask-resume":
      return back({}, "active");
    case "cancel":
      return back({ status: "cancelled", respondedAt: now, cancelledByYou: true, pausedByYou: null, canUndo: item.status === "accepted", restart: item.status === "accepted" ? "can-ask" : "none" }, "history");
    case "restart":
      return back({ restart: "asked-by-you" }, "history");
    case "decline-restart":
      return back({ restart: "can-ask" }, "history");
    default:
      return back({ status: action === "reject" ? "rejected" : "ignored", respondedAt: now }, "history");
  }
}
