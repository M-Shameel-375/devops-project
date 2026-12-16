import type { PostLanguage, SessionFormat, SkillAvailability, SkillLevel, SkillListing, SkillName, SkillType, SkillVisibility } from "@/modules/peer-to-peer/lib/skills";
import { createAdminClient } from "@/lib/supabase/admin";

interface ListingRow {
  id: string;
  type: SkillType;
  skill_id: string;
  experience_level: SkillLevel;
  years_experience: number | null;
  description: string | null;
  availability: SkillAvailability[];
  session_format: SessionFormat;
  visibility: SkillVisibility;
  view_count: number;
  archived_at: string | null;
  exchange_skill_ids: string[];
  open_to_any: boolean;
  languages: PostLanguage[];
  session_minutes: number;
  moderation_status: "active" | "removed";
  moderation_reason: string | null;
  created_at: string;
  updated_at: string;
  skills: { name: string; category: string } | null;
}

const LISTING_COLUMNS =
  "id, type, skill_id, experience_level, years_experience, description, availability, session_format, visibility, view_count, archived_at, exchange_skill_ids, open_to_any, languages, session_minutes, moderation_status, moderation_reason, created_at, updated_at, skills(name, category)";

/** Exchange skills must be real, active catalog skills, and not the post's own skill. */
export async function validExchange(ids: string[], ownSkillId: string): Promise<{ ids: string[] } | { error: string }> {
  const unique = [...new Set(ids)].filter((id) => id !== ownSkillId);
  if (unique.length === 0) return { ids: [] };

  const { data } = await createAdminClient().from("skills").select("id").in("id", unique).eq("is_active", true);
  if ((data ?? []).length !== unique.length) return { error: "One of the exchange skills isn't available any more." };

  return { ids: unique };
}

/**
 * Skill names barely change, yet almost every list needs them after its first query.
 * Keeping them for a few minutes saves that extra trip to the database. A renamed
 * skill shows its new name within this time.
 */
const SKILL_NAME_TTL_MS = 5 * 60_000;
const knownSkills = new Map<string, { skill: SkillName; at: number }>();

/** Names and categories for a set of skill IDs. */
export async function skillNameMap(ids: string[]) {
  const names = new Map<string, SkillName>();
  const now = Date.now();
  const missing: string[] = [];

  for (const id of new Set(ids)) {
    const known = knownSkills.get(id);
    if (known && now - known.at < SKILL_NAME_TTL_MS) names.set(id, known.skill);
    else missing.push(id);
  }
  if (missing.length === 0) return names;

  const { data } = await createAdminClient().from("skills").select("id, name, category").in("id", missing);
  if (knownSkills.size > 5000) knownSkills.clear();
  (data ?? []).forEach((row) => {
    const skill = { skillId: row.id, name: row.name, category: row.category };
    names.set(row.id, skill);
    knownSkills.set(row.id, { skill, at: now });
  });
  return names;
}

/** Loads one person's listings, with what's happening around each of them. */
export async function loadListings(userId: string, { archived = false }: { archived?: boolean } = {}): Promise<SkillListing[]> {
  const service = createAdminClient();
  let query = service.from("user_skills").select(LISTING_COLUMNS).eq("user_id", userId);
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const { data, error } = await query.order(archived ? "archived_at" : "created_at", { ascending: false });

  if (error) throw error;

  const rows = (data ?? []) as unknown as ListingRow[];
  if (rows.length === 0) return [];

  const involved = `sender_id.eq.${userId},receiver_id.eq.${userId}`;
  const [others, requests, sessions] = await Promise.all([
    service
      .from("user_skills")
      .select("skill_id, type")
      .in("skill_id", rows.map((row) => row.skill_id))
      .neq("user_id", userId)
      .eq("visibility", "public")
      .eq("moderation_status", "active")
      .is("archived_at", null),
    service.from("swap_requests").select("sender_id, sender_teach_skill_id, sender_learn_skill_id").or(involved),
    service
      .from("swap_sessions")
      .select("user_a_id, user_a_teach_skill_id, user_b_teach_skill_id")
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`),
  ]);

  const exchangeNames = await skillNameMap([...new Set(rows.flatMap((row) => row.exchange_skill_ids))]);

  const failure = others.error ?? requests.error ?? sessions.error;
  if (failure) throw failure;

  return rows.map((row) => {
    const teaching = row.type === "teach";
    const opposite = teaching ? "learn" : "teach";

    return {
      id: row.id,
      type: row.type,
      skillId: row.skill_id,
      skillName: row.skills?.name ?? "Unknown skill",
      category: row.skills?.category ?? "",
      level: row.experience_level,
      years: row.years_experience,
      description: row.description ?? "",
      availability: row.availability,
      format: row.session_format,
      visibility: row.visibility,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      archivedAt: row.archived_at,
      exchangeSkillIds: row.exchange_skill_ids,
      exchange: row.exchange_skill_ids.flatMap((id) => exchangeNames.get(id) ?? []),
      openToAny: row.open_to_any,
      languages: row.languages,
      sessionMinutes: row.session_minutes,
      moderation: { status: row.moderation_status, reason: row.moderation_reason },
      stats: {
        views: row.view_count,
        demand: (others.data ?? []).filter((other) => other.skill_id === row.skill_id && other.type === opposite).length,
        // A request's skills are written from the sender's side, so the receiver's are swapped.
        requests: (requests.data ?? []).filter((request) => {
          const sent = request.sender_id === userId;
          const skill = sent === teaching ? request.sender_teach_skill_id : request.sender_learn_skill_id;
          return skill === row.skill_id;
        }).length,
        sessions: (sessions.data ?? []).filter((session) => {
          const isA = session.user_a_id === userId;
          const skill = isA === teaching ? session.user_a_teach_skill_id : session.user_b_teach_skill_id;
          return skill === row.skill_id;
        }).length,
      },
    };
  });
}
