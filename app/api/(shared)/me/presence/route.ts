import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";

/** Marks the user as active now, for the online status shown in matching. */
export async function POST() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { error } = await createAdminClient().from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", user.id);
  if (error) console.error("Failed to update presence.", error);

  return new NextResponse(null, { status: 204 });
}
