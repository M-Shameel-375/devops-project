import { NextResponse } from "next/server";
import * as z from "zod";

import { conversationFor } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import type { RoomMedia } from "@/modules/peer-to-peer/lib/swap-room";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const LINK = /https?:\/\/[^\s<]+/gi;
const LIMIT = 300;

/** Photos, links and code shared in one chat, newest first. */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = z.uuid().safeParse((await context.params).id);
  if (!id.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const service = createAdminClient();
  const conversation = await conversationFor(service, id.data, user.id);
  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const { data, error } = await service
    .from("chat_messages")
    .select("id, sender_id, message_type, content, media_url, created_at")
    .eq("conversation_id", conversation.id)
    .is("deleted_at", null)
    .or("message_type.eq.image,message_type.eq.code,content.ilike.*http*")
    .order("created_at", { ascending: false })
    .limit(LIMIT);

  if (error) {
    console.error("Failed to load shared media.", error);
    return NextResponse.json({ error: "Unable to load shared files." }, { status: 500 });
  }

  const media: RoomMedia = { photos: [], links: [], code: [] };
  const seen = new Set<string>();

  for (const row of data ?? []) {
    const mine = row.sender_id === user.id;
    if (row.message_type === "image" && row.media_url) media.photos.push({ id: row.id, url: row.media_url, caption: row.content, createdAt: row.created_at, mine });
    if (row.message_type === "code") media.code.push({ id: row.id, preview: row.content.split("\n").find((line: string) => line.trim()) ?? "Code", createdAt: row.created_at, mine });
    if (row.message_type === "text") {
      for (const url of row.content.match(LINK) ?? []) {
        if (seen.has(url)) continue;
        seen.add(url);
        media.links.push({ id: row.id, url, createdAt: row.created_at, mine });
      }
    }
  }

  return NextResponse.json(media, { headers: { "Cache-Control": "no-store" } });
}

export const GET = withHttpMetrics("GET", "/api/chat/[id]/media", __httpMetrics_GET);
