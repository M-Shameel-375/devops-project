import { NextResponse } from "next/server";
import * as z from "zod";

import { loadListings, validExchange } from "@/modules/peer-to-peer/server/skills";
import { notifyNewMatches } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { updateSkillSchema } from "@/modules/peer-to-peer/lib/schemas";
import { withHttpMetrics } from "@/lib/http-metrics";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = { error: "This skill wasn't found." };

async function listingId(context: Context) {
  const parsed = z.uuid().safeParse((await context.params).id);
  return parsed.success ? parsed.data : null;
}

async function __httpMetrics_GET(_request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await listingId(context);
  if (!id) return NextResponse.json(NOT_FOUND, { status: 404 });

  try {
    const listing = (await loadListings(user.id)).find((item) => item.id === id);
    if (!listing) return NextResponse.json(NOT_FOUND, { status: 404 });

    return NextResponse.json(listing, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load skill listing.", error);
    return NextResponse.json({ error: "Unable to load this skill." }, { status: 500 });
  }
}

async function __httpMetrics_PATCH(request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await listingId(context);
  if (!id) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = updateSkillSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details and try again." }, { status: 400 });
  }

  const service = createAdminClient();
  const { data: current } = await service
    .from("user_skills")
    .select("skill_id, type, visibility, moderation_status, archived_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!current || current.archived_at) return NextResponse.json(NOT_FOUND, { status: 404 });

  const { level, years, description, availability, format, visibility, exchangeSkillIds, openToAny, languages, sessionMinutes } = body.data;

  let exchangeIds: string[] | undefined;
  if (exchangeSkillIds !== undefined) {
    const exchange = await validExchange(exchangeSkillIds, current.skill_id);
    if ("error" in exchange) return NextResponse.json({ error: exchange.error }, { status: 400 });
    exchangeIds = exchange.ids;
  }

  if (visibility === "public" && current.moderation_status === "removed") {
    return NextResponse.json({ error: "An admin took this skill down, so it can't be shown again until they restore it." }, { status: 403 });
  }

  const { error } = await service
    .from("user_skills")
    .update({
      updated_at: new Date().toISOString(),
      ...(level !== undefined && { experience_level: level }),
      ...(years !== undefined && { years_experience: years }),
      ...(description !== undefined && { description: description || null }),
      ...(availability !== undefined && { availability }),
      ...(format !== undefined && { session_format: format }),
      ...(visibility !== undefined && { visibility }),
      ...(exchangeIds !== undefined && { exchange_skill_ids: exchangeIds }),
      ...(openToAny !== undefined && { open_to_any: current.type === "teach" && openToAny }),
      ...(languages !== undefined && { languages }),
      ...(sessionMinutes !== undefined && { session_minutes: sessionMinutes }),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Failed to update skill listing.", error);
    return NextResponse.json({ error: "Unable to save this skill." }, { status: 500 });
  }

  if (visibility === "public" && current.visibility !== "public") await notifyNewMatches(user.id, current.skill_id, current.type);

  return NextResponse.json({ success: true });
}

/** Removing a skill archives it, so swaps that used it keep their history. */
async function __httpMetrics_DELETE(_request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await listingId(context);
  if (!id) return NextResponse.json(NOT_FOUND, { status: 404 });

  const { data, error } = await createAdminClient()
    .from("user_skills")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to archive skill listing.", error);
    return NextResponse.json({ error: "Unable to remove this skill." }, { status: 500 });
  }

  return data ? NextResponse.json({ success: true }) : NextResponse.json(NOT_FOUND, { status: 404 });
}

export const GET = withHttpMetrics("GET", "/api/me/skills/[id]", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/me/skills/[id]", __httpMetrics_PATCH);
export const DELETE = withHttpMetrics("DELETE", "/api/me/skills/[id]", __httpMetrics_DELETE);
