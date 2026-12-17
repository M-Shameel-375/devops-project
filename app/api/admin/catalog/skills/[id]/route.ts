import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { nameTaken } from "@/modules/admin/server/moderation";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    categoryId: z.uuid().optional(),
    description: z.string().trim().max(300).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), { message: "Nothing to change." });

/**
 * Renames, moves or switches off a skill. A switched-off skill can't be chosen for new posts;
 * posts that already use it stay as they are.
 */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This skill wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details." }, { status: 400 });

  const service = createAdminClient();
  const { data: skill } = await service.from("skills").select("id, name").eq("id", parsed.data).maybeSingle();
  if (!skill) return NextResponse.json({ error: "This skill wasn't found." }, { status: 404 });

  const { name, categoryId, description, isActive } = body.data;
  if (name && (await nameTaken(service, "skills", name, skill.id))) return NextResponse.json({ error: "A skill with this name already exists." }, { status: 409 });

  const update: Record<string, unknown> = {};
  if (name) update.name = name;
  if (description !== undefined) update.description = description || null;
  if (isActive !== undefined) update.is_active = isActive;
  if (categoryId) {
    const { data: category } = await service.from("skill_categories").select("id, name").eq("id", categoryId).maybeSingle();
    if (!category) return NextResponse.json({ error: "That category wasn't found." }, { status: 404 });
    update.category = category.name;
    update.category_id = category.id;
  }

  const { error } = await service.from("skills").update(update).eq("id", skill.id);
  if (error) {
    console.error("Failed to update skill.", error);
    return NextResponse.json({ error: "Unable to update this skill." }, { status: 500 });
  }

  const changes = [name && name !== skill.name && `renamed to ${name}`, categoryId && "category changed", isActive === false && "switched off", isActive === true && "switched on", description !== undefined && "description edited"].filter(Boolean).join(", ");
  const logged = await writeAdminLog({ actor, action: "catalog_skill_changed", targetLabel: skill.name, reason: changes || null });

  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/catalog/skills/[id]", __httpMetrics_PATCH);
