import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import type { AdminCatalog } from "@/modules/admin/lib/moderation";
import { nameTaken, slugify } from "@/modules/admin/server/moderation";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const nameField = z.string().trim().min(2, "Use at least 2 characters.").max(60, "Use 60 characters or fewer.");
const descriptionField = z.string().trim().max(300).optional();

const bodySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("skill"), name: nameField, categoryId: z.uuid("Choose a category."), description: descriptionField }),
  z.object({ kind: z.literal("category"), name: nameField, description: descriptionField }),
]);

/** The whole catalog, with how many live posts use each skill. */
async function __httpMetrics_GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const service = createAdminClient();
  const [categories, skills, usage] = await Promise.all([
    service.from("skill_categories").select("id, name, description, is_active, sort_order").order("sort_order").order("name"),
    service.from("skills").select("id, name, description, category, category_id, is_active, created_at").order("name"),
    service.from("user_skills").select("skill_id, type").is("archived_at", null).eq("moderation_status", "active").limit(20000),
  ]);

  if (categories.error || skills.error || usage.error) {
    console.error("Failed to load catalog.", categories.error ?? skills.error ?? usage.error);
    return NextResponse.json({ error: "Unable to load the skill catalog." }, { status: 500 });
  }

  const counts = new Map<string, { offers: number; requests: number }>();
  for (const row of usage.data ?? []) {
    const entry = counts.get(row.skill_id) ?? { offers: 0, requests: 0 };
    if (row.type === "teach") entry.offers += 1;
    else entry.requests += 1;
    counts.set(row.skill_id, entry);
  }

  return NextResponse.json(
    {
      categories: (categories.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        isActive: row.is_active,
        skillCount: (skills.data ?? []).filter((skill) => skill.category_id === row.id).length,
      })),
      skills: (skills.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        categoryId: row.category_id,
        category: row.category ?? "",
        isActive: row.is_active,
        createdAt: row.created_at,
        ...(counts.get(row.id) ?? { offers: 0, requests: 0 }),
      })),
    } satisfies AdminCatalog,
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Adds a skill or a category. */
async function __httpMetrics_POST(request: Request) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details." }, { status: 400 });

  const service = createAdminClient();
  const input = body.data;
  const table = input.kind === "skill" ? "skills" : "skill_categories";

  if (await nameTaken(service, table, input.name)) {
    return NextResponse.json({ error: `A ${input.kind} with this name already exists.` }, { status: 409 });
  }

  const slug = `${slugify(input.name)}-${randomBytes(3).toString("hex")}`;
  let error;

  if (input.kind === "skill") {
    const { data: category } = await service.from("skill_categories").select("id, name").eq("id", input.categoryId).maybeSingle();
    if (!category) return NextResponse.json({ error: "That category wasn't found." }, { status: 404 });

    ({ error } = await service.from("skills").insert({ name: input.name, slug, description: input.description || null, category: category.name, category_id: category.id, is_active: true }));
  } else {
    const { data: last } = await service.from("skill_categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    ({ error } = await service.from("skill_categories").insert({ name: input.name, slug, description: input.description || null, sort_order: (last?.sort_order ?? 0) + 1, is_active: true }));
  }

  if (error) {
    console.error("Failed to add to catalog.", error);
    return NextResponse.json({ error: "Unable to add it to the catalog." }, { status: 500 });
  }

  const logged = await writeAdminLog({ actor, action: input.kind === "skill" ? "catalog_skill_added" : "catalog_category_added", targetLabel: input.name });
  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING }, { status: 201 });
}

export const GET = withHttpMetrics("GET", "/api/admin/catalog", __httpMetrics_GET);
export const POST = withHttpMetrics("POST", "/api/admin/catalog", __httpMetrics_POST);
