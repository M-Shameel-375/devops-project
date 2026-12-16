import { initialsFor } from "@/lib/initials";
import { notify } from "@/shared/notifications/notify";
import type { PostLanguage, SessionFormat, SkillAvailability, SkillLevel, SkillName, SkillType } from "@/modules/peer-to-peer/lib/skills";
import { skillNameMap } from "@/modules/peer-to-peer/server/skills";
import { createAdminClient } from "@/lib/supabase/admin";
import { ONLINE_WINDOW_MS, type MatchReason, type MatchTier, type PairStatus, type PersonSummary, type PostSummary, type SkillRef, type SwapMatch } from "@/modules/peer-to-peer/lib/swaps";

type Service = ReturnType<typeof createAdminClient>;

export interface LiveListing {
  id: string;
  user_id: string;
  skill_id: string;
  type: SkillType;
  experience_level: SkillLevel;
  years_experience: number | null;
  description: string | null;
  availability: SkillAvailability[];
  session_format: SessionFormat;
  exchange_skill_ids: string[];
  open_to_any: boolean;
  languages: PostLanguage[];
  session_minutes: number;
  created_at: string;
  skills: { name: string; category: string } | null;
}

export const LIVE_LISTING_COLUMNS =
  "id, user_id, skill_id, type, experience_level, years_experience, description, availability, session_format, exchange_skill_ids, open_to_any, languages, session_minutes, created_at, skills!inner(name, category)";

const LEVEL_RANK: Record<SkillLevel, number> = { beginner: 0, intermediate: 1, advanced: 2, expert: 3 };

/** Posts other people can see: not removed by an admin, not archived, not paused by the owner. */
export function liveListings(service: Service) {
  return service.from("user_skills").select(LIVE_LISTING_COLUMNS).is("archived_at", null).eq("moderation_status", "active").eq("visibility", "public");
}

export function toSkillRef(listing: LiveListing): SkillRef {
  return {
    skillId: listing.skill_id,
    name: listing.skills?.name ?? "Unknown skill",
    category: listing.skills?.category ?? "",
    level: listing.experience_level,
    availability: listing.availability,
  };
}

export function toPostSummary(listing: LiveListing, names: Map<string, SkillName>): PostSummary {
  return {
    listingId: listing.id,
    type: listing.type,
    skill: toSkillRef(listing),
    exchange: listing.exchange_skill_ids.flatMap((id) => names.get(id) ?? []),
    openToAny: listing.open_to_any,
    languages: listing.languages,
    sessionMinutes: listing.session_minutes,
  };
}

/** What a person can teach and wants to learn, across every live post they have. */
export interface SkillSets {
  teach: Map<string, SkillRef>;
  learn: Map<string, SkillRef>;
  /** One of their offers accepts anything in return. */
  openToAny: boolean;
  /** Languages they can learn or teach in. */
  languages: Set<PostLanguage>;
}

export function skillSets(listings: LiveListing[], names: Map<string, SkillName>): SkillSets {
  const sets: SkillSets = { teach: new Map(), learn: new Map(), openToAny: false, languages: new Set(listings.flatMap((listing) => listing.languages ?? [])) };
  const exchangeRef = (id: string, listing: LiveListing): SkillRef | null => {
    const name = names.get(id);
    return name ? { ...name, level: "beginner", availability: listing.availability } : null;
  };

  // Main skills first, so their real level wins over an exchange mention.
  for (const listing of listings) {
    (listing.type === "teach" ? sets.teach : sets.learn).set(listing.skill_id, toSkillRef(listing));
    if (listing.type === "teach" && listing.open_to_any) sets.openToAny = true;
  }

  for (const listing of listings) {
    // An offer's exchange is what they want to learn. A request's exchange is what they can teach back.
    const target = listing.type === "teach" ? sets.learn : sets.teach;
    for (const id of listing.exchange_skill_ids) {
      const ref = exchangeRef(id, listing);
      if (ref && !target.has(id)) target.set(id, ref);
    }
  }

  return sets;
}

/** People this user must never be shown to, or shown: blocked either way, suspended, or private profiles. */
export async function excludedPeople(service: Service, userId: string) {
  const [blocks, banned, privateProfiles] = await Promise.all([
    service.from("blocks").select("blocker_id, blocked_user_id, blocked_id").or(`blocker_id.eq.${userId},blocked_user_id.eq.${userId},blocked_id.eq.${userId}`),
    service.from("profiles").select("id").eq("is_banned", true),
    service.from("user_preferences").select("user_id").eq("profile_visibility", "private"),
  ]);

  const excluded = new Set<string>([userId]);
  for (const row of blocks.data ?? []) {
    [row.blocker_id, row.blocked_user_id, row.blocked_id].forEach((id) => id && id !== userId && excluded.add(id));
  }
  (banned.data ?? []).forEach((row) => excluded.add(row.id));
  (privateProfiles.data ?? []).forEach((row) => row.user_id !== userId && excluded.add(row.user_id));

  return excluded;
}

export async function isBlockedBetween(service: Service, a: string, b: string) {
  const { data } = await service
    .from("blocks")
    .select("id")
    .or(`and(blocker_id.eq.${a},blocked_user_id.eq.${b}),and(blocker_id.eq.${b},blocked_user_id.eq.${a})`)
    .limit(1);

  return Boolean(data?.length);
}

/** Public details for a set of people, with online status only for those who allow it. */
export async function loadPeople(service: Service, ids: string[]) {
  const people = new Map<string, PersonSummary>();
  if (ids.length === 0) return people;

  const [profiles, prefs] = await Promise.all([
    service
      .from("profiles")
      .select("id, display_name, full_name, username, avatar_url, headline, location, trust_score, avg_swap_rating, total_swap_sessions, last_seen_at")
      .in("id", ids),
    service.from("user_preferences").select("user_id, show_online_status").in("user_id", ids),
  ]);

  const hidesOnline = new Set((prefs.data ?? []).filter((row) => row.show_online_status === false).map((row) => row.user_id));
  const now = Date.now();

  for (const profile of profiles.data ?? []) {
    const name = profile.display_name || profile.full_name || profile.username || "Skill-Verse member";
    people.set(profile.id, {
      id: profile.id,
      name,
      username: profile.username ?? "",
      initials: initialsFor(name),
      avatarUrl: profile.avatar_url ?? null,
      headline: profile.headline ?? "",
      location: profile.location ?? "",
      trust: Number(profile.trust_score ?? 0),
      rating: Number(profile.avg_swap_rating ?? 0),
      sessions: Number(profile.total_swap_sessions ?? 0),
      online: !hidesOnline.has(profile.id) && Boolean(profile.last_seen_at) && now - new Date(profile.last_seen_at!).getTime() < ONLINE_WINDOW_MS,
    });
  }

  return people;
}

const PAIR_RANK: Record<PairStatus, number> = { none: 0, sent: 1, received: 2, active: 3 };

/** How this user stands with each other person: a request either way, or an active swap. */
export async function pairStatuses(service: Service, userId: string) {
  const { data } = await service
    .from("swap_requests")
    .select("sender_id, receiver_id, status")
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .in("status", ["pending", "ignored", "accepted"]);

  const statuses = new Map<string, PairStatus>();
  for (const row of data ?? []) {
    const other = row.sender_id === userId ? row.receiver_id : row.sender_id;
    // A received request that was ignored no longer needs attention, so it doesn't block a new one.
    if (row.status === "ignored" && row.receiver_id === userId) continue;
    const status: PairStatus = row.status === "accepted" ? "active" : row.sender_id === userId ? "sent" : "received";
    // With several swaps between two people, the strongest wins: swapping, then asked you, then sent.
    if (PAIR_RANK[status] > PAIR_RANK[statuses.get(other) ?? "none"]) statuses.set(other, status);
  }

  return statuses;
}

/** Loads one person's live posts and works out their skill sets. */
export async function personSkillSets(service: Service, userId: string) {
  const { data, error } = await liveListings(service).eq("user_id", userId);
  if (error) throw error;

  const listings = (data ?? []) as unknown as LiveListing[];
  const names = await skillNameMap([...new Set(listings.flatMap((item) => item.exchange_skill_ids))]);
  return { listings, names, sets: skillSets(listings, names) };
}

function overlaps(a: SkillAvailability[], b: SkillAvailability[]) {
  return a.includes("flexible") || b.includes("flexible") || a.some((slot) => b.includes(slot));
}

const inList = (ids: string[]) => `(${ids.join(",")})`;

/** How many matching skills count as "fully covered" on each side. More than this adds nothing. */
const ENOUGH_SKILLS = 2;
const share = (part: number, whole: number) => (whole ? part / whole : 0);

/**
 * The match score, from parts anyone can check. Each part is 0 to 1:
 * - Skills (50%): how much of what you want they teach, and of what they want you teach.
 *   A one-way match can only earn half of this part, so it always ranks below a two-way one.
 *   A side that only matches through "open to anything" counts half.
 * - Level (15%): of the skills they'd teach you, how many they know better than you do.
 * - Times (15%): of the matching skills, how many share a free time.
 * - Language (10%): whether you have a session language in common.
 * - Trust (10%): their Trust Score out of 100.
 */
function matchScore({ mine, other, youTeach, youLearn, tier, viaOpen, trust }: { mine: SkillSets; other: SkillSets; youTeach: SkillRef[]; youLearn: SkillRef[]; tier: MatchTier; viaOpen: boolean; trust: number }) {
  const youTeachReal = youTeach.filter((skill) => other.learn.has(skill.skillId)).length;
  const youLearnReal = youLearn.filter((skill) => mine.learn.has(skill.skillId)).length;
  const giveSide = Math.min(1, youTeachReal / Math.min(ENOUGH_SKILLS, Math.max(1, other.learn.size))) || (viaOpen && youTeach.length ? 0.5 : 0);
  const getSide = Math.min(1, youLearnReal / Math.min(ENOUGH_SKILLS, Math.max(1, mine.learn.size))) || (viaOpen && youLearn.length ? 0.5 : 0);
  const skills = tier === "full" ? (giveSide + getSide) / 2 : Math.max(giveSide, getSide) / 2;

  const learnable = youLearn.filter((skill) => mine.learn.has(skill.skillId));
  const level = learnable.length
    ? share(learnable.filter((skill) => LEVEL_RANK[skill.level] > LEVEL_RANK[mine.learn.get(skill.skillId)!.level]).length, learnable.length)
    : 0.5;

  const pairs = [...youTeach, ...youLearn];
  const times = pairs.length
    ? share(pairs.filter((skill) => {
        const own = mine.teach.get(skill.skillId) ?? mine.learn.get(skill.skillId);
        return own ? overlaps(own.availability, skill.availability) : false;
      }).length, pairs.length)
    : 0;

  const language = mine.languages.size && other.languages.size ? ([...mine.languages].some((item) => other.languages.has(item)) ? 1 : 0) : 0.5;
  const trustPart = Math.max(0, Math.min(trust, 100)) / 100;

  const reasons: MatchReason[] = [
    { label: tier === "full" ? "Skills you can trade both ways" : "Skills, one way only", value: Math.round(skills * 100), weight: 0.5 },
    { label: "They know it better than you", value: Math.round(level * 100), weight: 0.15 },
    { label: "Free at the same times", value: Math.round(times * 100), weight: 0.15 },
    { label: "A language in common", value: Math.round(language * 100), weight: 0.1 },
    { label: "Their Trust Score", value: Math.round(trustPart * 100), weight: 0.1 },
  ];
  const score = Math.round(reasons.reduce((sum, reason) => sum + reason.value * reason.weight, 0));
  return { score, reasons };
}

/**
 * Connects people through their posts.
 * Full: you teach something they want AND they teach something you want
 * (an "open to anything" offer counts as wanting anything).
 * Partial: only one direction matches.
 */
export async function findMatches(userId: string): Promise<SwapMatch[]> {
  const service = createAdminClient();
  const { sets: mine } = await personSkillSets(service, userId);
  const mySkillIds = [...new Set([...mine.teach.keys(), ...mine.learn.keys()])];
  if (mySkillIds.length === 0) return [];

  const [{ data: candidates, error }, excluded, statuses] = await Promise.all([
    liveListings(service)
      .neq("user_id", userId)
      .or(`skill_id.in.${inList(mySkillIds)},exchange_skill_ids.ov.{${mySkillIds.join(",")}}`)
      .limit(2000),
    excludedPeople(service, userId),
    pairStatuses(service, userId),
  ]);
  if (error) throw error;

  const personIds = [...new Set(((candidates ?? []) as unknown as LiveListing[]).map((item) => item.user_id))].filter((id) => !excluded.has(id)).slice(0, 300);
  if (personIds.length === 0) return [];

  // Everything those people post, so "open to anything" and exchanges are counted fully.
  // Their profiles load at the same time, since both only need the list of people.
  const [{ data: theirs, error: theirsError }, people] = await Promise.all([
    liveListings(service).in("user_id", personIds),
    loadPeople(service, personIds),
  ]);
  if (theirsError) throw theirsError;

  const byPerson = new Map<string, LiveListing[]>();
  for (const listing of (theirs ?? []) as unknown as LiveListing[]) byPerson.set(listing.user_id, [...(byPerson.get(listing.user_id) ?? []), listing]);

  const names = await skillNameMap([...new Set(((theirs ?? []) as unknown as LiveListing[]).flatMap((item) => item.exchange_skill_ids))]);

  const matches: SwapMatch[] = [];

  for (const [personId, listings] of byPerson) {
    const person = people.get(personId);
    if (!person) continue;

    const other = skillSets(listings, names);
    let youTeach = [...mine.teach.values()].filter((skill) => other.learn.has(skill.skillId));
    let youLearn = [...other.teach.values()].filter((skill) => mine.learn.has(skill.skillId));
    let viaOpen = false;

    // They want anything in return, and teach something you want.
    if (youTeach.length === 0 && youLearn.length > 0 && other.openToAny) {
      youTeach = [...mine.teach.values()].slice(0, 3);
      viaOpen = youTeach.length > 0;
    }
    // You want anything in return, and they want something you teach.
    if (youLearn.length === 0 && youTeach.length > 0 && mine.openToAny) {
      youLearn = [...other.teach.values()].slice(0, 3);
      viaOpen = viaOpen || youLearn.length > 0;
    }

    if (youTeach.length === 0 && youLearn.length === 0) continue;

    const tier: MatchTier = youTeach.length > 0 && youLearn.length > 0 ? "full" : "partial";
    const { score, reasons } = matchScore({ mine, other, youTeach, youLearn, tier, viaOpen, trust: person.trust });
    matches.push({ person, tier, youTeach, youLearn, score, reasons, pairStatus: statuses.get(personId) ?? "none", viaOpen });
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 100);
}

const NEW_MATCH_NOTIFY_LIMIT = 25;

/**
 * Tells people that a new post fits them:
 * an offer fits people who want that skill, a request fits people who teach it.
 */
export async function notifyNewMatches(userId: string, skillId: string, type: SkillType) {
  try {
    const service = createAdminClient();
    const fits =
      type === "teach"
        ? `and(type.eq.learn,skill_id.eq.${skillId}),and(type.eq.teach,exchange_skill_ids.cs.{${skillId}})`
        : `and(type.eq.teach,skill_id.eq.${skillId}),and(type.eq.learn,exchange_skill_ids.cs.{${skillId}})`;

    const [{ data: others }, excluded, { data: skill }, { data: profile }] = await Promise.all([
      liveListings(service).neq("user_id", userId).or(fits).limit(200),
      excludedPeople(service, userId),
      service.from("skills").select("name").eq("id", skillId).maybeSingle(),
      service.from("profiles").select("display_name, full_name").eq("id", userId).maybeSingle(),
    ]);

    const name = profile?.display_name || profile?.full_name || "Someone new";
    const skillName = skill?.name ?? "a skill";
    const recipients = [...new Set(((others ?? []) as unknown as LiveListing[]).map((item) => item.user_id))].filter((id) => !excluded.has(id)).slice(0, NEW_MATCH_NOTIFY_LIMIT);

    await notify(
      recipients.map((recipient) => ({
        userId: recipient,
        type: "new_match" as const,
        title: "New match for you",
        body: type === "teach" ? `${name} can teach ${skillName}.` : `${name} wants to learn ${skillName}.`,
        link: "/matches",
      })),
    );
  } catch (error) {
    console.error("Failed to send new match notifications.", error);
  }
}
