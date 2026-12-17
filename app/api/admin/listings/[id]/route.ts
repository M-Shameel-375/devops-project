import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { notify } from "@/shared/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z
  .object({ action: z.enum(["remove", "restore"]), reason: z.string().trim().max(500).optional() })
  .refine((body) => body.action !== "remove" || (body.reason?.length ?? 0) >= 3, { message: "A reason is required to take a listing down." });

/** Takes a listing down, or puts it back. Either way the owner is told. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This listing wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That action isn't valid." }, { status: 400 });

  const { action, reason } = body.data;
  const service = createAdminClient();
  const removing = action === "remove";

  const { data, error } = await service
    .from("user_skills")
    .update({
      moderation_status: removing ? "removed" : "active",
      moderation_reason: removing ? reason : null,
      moderated_by: actor.user.id,
      moderated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data)
    .eq("moderation_status", removing ? "active" : "removed")
    .select("user_id, type, skills(name)")
    .maybeSingle();

  if (error) {
    console.error("Failed to moderate listing.", error);
    return NextResponse.json({ error: "Unable to update this listing." }, { status: 500 });
  }

  if (!data) return NextResponse.json({ error: "This listing has already changed. Refresh to see where it stands." }, { status: 409 });

  const skillName = (data as unknown as { skills: { name: string } | null }).skills?.name ?? "a skill";
  const label = `${skillName} (${data.type === "teach" ? "offer" : "request"})`;

  await notify([
    removing
      ? { userId: data.user_id, type: "listing_removed", title: "A skill listing was taken down", body: `An admin took down ${skillName}. Reason: ${reason}`, link: "/skills" }
      : { userId: data.user_id, type: "listing_restored", title: "A skill listing is back", body: `An admin restored ${skillName}. Others can see it again.`, link: "/skills" },
  ]);

  const logged = await writeAdminLog({ actor, action: removing ? "listing_removed" : "listing_restored", targetUserId: data.user_id, targetLabel: label, reason: reason ?? null });

  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const PATCH = withHttpMetrics("PATCH", "/api/admin/listings/[id]", __httpMetrics_PATCH);
