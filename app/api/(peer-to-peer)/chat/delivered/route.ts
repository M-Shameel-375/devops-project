import { NextResponse } from "next/server";

import { markReceipts } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";

/** Marks every waiting message to this person as delivered. Called when the app is open. */
export async function POST() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();
  const { data } = await service.from("chat_conversations").select("id").or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`);
  await markReceipts(service, (data ?? []).map((row) => row.id), user.id, false);

  return new NextResponse(null, { status: 204 });
}
