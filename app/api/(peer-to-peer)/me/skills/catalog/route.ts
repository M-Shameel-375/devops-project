import { NextResponse } from "next/server";

import type { SkillCatalog } from "@/modules/peer-to-peer/lib/skills";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();
  const [categories, skills] = await Promise.all([
    service.from("skill_categories").select("id, name").eq("is_active", true).order("name"),
    service.from("skills").select("id, name, category").eq("is_active", true).order("name"),
  ]);

  if (categories.error || skills.error) {
    console.error("Failed to load skill catalog.", categories.error ?? skills.error);
    return NextResponse.json({ error: "Unable to load the skill list." }, { status: 500 });
  }

  return NextResponse.json({ categories: categories.data, skills: skills.data } satisfies SkillCatalog);
}

export const GET = withHttpMetrics("GET", "/api/me/skills/catalog", __httpMetrics_GET);
