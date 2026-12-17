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
    description: z.string().trim().max(300).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), { message: "Nothing to change." });

/** Renames or switches off a category. A switched-off category can't be picked for new skills. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This category wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details." }, { status: 400 });

  const service = createAdminClient();
  const { data: category } = await service.from("skill_categories").select("id, name").eq("id", parsed.data).maybeSingle();
  if (!category) return NextResponse.json({ error: "This category wasn't found." }, { status: 404 });

  const { name, description, isActive } = body.data;
  if (name && (await nameTaken(service, "skill_categories", name, category.id))) return NextResponse.json({ error: "A category with this name already exists." }, { status: 409 });

  const update: Record<string, unknown> = {};
  if (name) update.name = name;
  if (description !== undefined) update.description = description || null;
  if (isActive !== undefined) update.is_active = isActive;

  const { error } = await service.from("skill_categories").update(update).eq("id", category.id);
  if (error) {
    console.error("Failed to update category.", error);
    return NextResponse.json({ error: "Unable to update this category." }, { status: 500 });
  }

  // Skills keep a copy of their category name for fast reads.
  if (name && name !== category.name) await service.from("skills").update({ category: name }).eq("category_id", category.id);

  const changes = [name && name !== category.name && `renamed to ${name}`, isActive === false && "switched off", isActive === true && "switched on", description !== undefined && "description edited"].filter(Boolean).join(", ");
  const logged = await writeAdminLog({ actor, action: "catalog_category_changed", targetLabel: category.name, reason: changes || null });

  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/catalog/categories/[id]", __httpMetrics_PATCH);
