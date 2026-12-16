import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { allowInMemory } from "@/shared/auth/rate-limit";
import { requireUser } from "@/shared/auth/user-auth";
import { nextUsernameChange, normalizeUsername, usernameProblem } from "@/shared/account/username";

const CHECKS_PER_MINUTE = 60;

/** Whether a username is free for you, and when you can next change yours. */
export async function GET(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  if (!allowInMemory(`username-check:${user.id}`, CHECKS_PER_MINUTE, 60)) {
    return NextResponse.json({ error: "Too many checks. Please wait a moment." }, { status: 429 });
  }

  const name = normalizeUsername(new URL(request.url).searchParams.get("name") ?? "");
  const service = createAdminClient();
  const { data: me } = await service.from("profiles").select("username, last_username_change").eq("id", user.id).maybeSingle();
  const next = nextUsernameChange(me?.last_username_change ?? null);

  const problem = name ? usernameProblem(name) : null;
  let available = false;
  if (name && !problem) {
    if (name === me?.username) available = true;
    else {
      const { count } = await service.from("profiles").select("id", { count: "exact", head: true }).eq("username", name);
      available = !count;
    }
  }

  return NextResponse.json(
    { name, available, problem: problem ?? (name && !available ? "That username is taken." : null), nextChangeAt: next?.toISOString() ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
