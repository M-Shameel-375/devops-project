import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";

import { allowAuthRequest } from "@/shared/auth/rate-limit";
import { MAX_LISTINGS_PER_USER } from "@/modules/peer-to-peer/lib/skills";
import { loadListings, validExchange } from "@/modules/peer-to-peer/server/skills";
import { notifyNewMatches } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { createSkillSchema, type CreateSkillInput } from "@/modules/peer-to-peer/lib/schemas";
import { withHttpMetrics } from "@/lib/http-metrics";

const NO_STORE = { "Cache-Control": "no-store" };
const NEW_SKILLS_PER_HOUR = 10;

async function __httpMetrics_GET(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const archived = new URL(request.url).searchParams.get("archived") === "1";

  try {
    return NextResponse.json(await loadListings(user.id, { archived }), { headers: NO_STORE });
  } catch (error) {
    console.error("Failed to load skill listings.", error);
    return NextResponse.json({ error: "Unable to load your skills." }, { status: 500 });
  }
}

/** Finds the skill for a new listing, adding a new one to the catalog when needed. */
async function resolveSkillId(input: CreateSkillInput, userId: string) {
  const service = createAdminClient();

  if (input.skillId) {
    const { data } = await service.from("skills").select("id").eq("id", input.skillId).eq("is_active", true).maybeSingle();
    return data ? { id: data.id } : { error: "That skill is no longer available.", status: 404 };
  }

  const name = input.customName!;
  const { data: existing, error: lookupError } = await service.from("skills").select("id, name").eq("is_active", true);
  if (lookupError) throw lookupError;

  const match = existing.find((skill) => skill.name.toLowerCase() === name.toLowerCase());
  if (match) return { id: match.id };

  if (!(await allowAuthRequest(`new-skill:${userId}`, NEW_SKILLS_PER_HOUR, 3600))) {
    return { error: "You've added a lot of new skills. Please try again later.", status: 429 };
  }

  const { data: category } = await service.from("skill_categories").select("id, name").eq("id", input.categoryId!).eq("is_active", true).maybeSingle();
  if (!category) return { error: "Choose a category for this skill.", status: 400 };

  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "skill"}-${randomBytes(3).toString("hex")}`;
  const { data: created, error } = await service
    .from("skills")
    .insert({ name, slug, category: category.name, category_id: category.id })
    .select("id")
    .single();
  if (error) throw error;

  return { id: created.id };
}

async function __httpMetrics_POST(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = createSkillSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details and try again." }, { status: 400 });
  }

  // A swap needs both sides: what you teach, and what you want back.
  if (body.data.type === "teach" && body.data.exchangeSkillIds.length === 0 && !body.data.openToAny) {
    return NextResponse.json({ error: "Pick at least one skill you want to learn in return, or choose Open to learning anything." }, { status: 400 });
  }

  const service = createAdminClient();

  try {
    const { count } = await service.from("user_skills").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("archived_at", null);
    if ((count ?? 0) >= MAX_LISTINGS_PER_USER) {
      return NextResponse.json({ error: `You can list up to ${MAX_LISTINGS_PER_USER} skills.` }, { status: 400 });
    }

    const skill = await resolveSkillId(body.data, user.id);
    if ("error" in skill) return NextResponse.json({ error: skill.error }, { status: skill.status });

    const exchange = await validExchange(body.data.exchangeSkillIds, skill.id);
    if ("error" in exchange) return NextResponse.json({ error: exchange.error }, { status: 400 });

    const details = {
      exchange_skill_ids: exchange.ids,
      open_to_any: body.data.type === "teach" && body.data.openToAny,
      languages: body.data.languages,
      session_minutes: body.data.sessionMinutes,
      experience_level: body.data.level,
      years_experience: body.data.years,
      description: body.data.description || null,
      availability: body.data.availability,
      session_format: body.data.format,
      visibility: body.data.visibility,
    };

    // Adding a skill you removed before brings back the same listing, with its history.
    const { data: earlier } = await service
      .from("user_skills")
      .select("id, archived_at, moderation_status")
      .eq("user_id", user.id)
      .eq("skill_id", skill.id)
      .eq("type", body.data.type)
      .maybeSingle();

    if (earlier && !earlier.archived_at) {
      return NextResponse.json({ error: "You already have this skill listed in this direction." }, { status: 409 });
    }

    if (earlier) {
      const { error: restoreError } = await service
        .from("user_skills")
        .update({ ...details, archived_at: null, updated_at: new Date().toISOString() })
        .eq("id", earlier.id);
      if (restoreError) throw restoreError;

      if (body.data.visibility === "public" && earlier.moderation_status === "active") await notifyNewMatches(user.id, skill.id, body.data.type);
      return NextResponse.json({ id: earlier.id }, { status: 201 });
    }

    const { data, error } = await service
      .from("user_skills")
      .insert({
        user_id: user.id,
        skill_id: skill.id,
        type: body.data.type,
        ...details,
        experience_level: body.data.level,
        years_experience: body.data.years,
        description: body.data.description || null,
        availability: body.data.availability,
        session_format: body.data.format,
        visibility: body.data.visibility,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "You already have this skill listed in this direction." }, { status: 409 });
      }
      throw error;
    }

    if (body.data.visibility === "public") await notifyNewMatches(user.id, skill.id, body.data.type);

    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to create skill listing.", error);
    return NextResponse.json({ error: "Unable to add this skill." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/me/skills", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/me/skills", __httpMetrics_POST);
