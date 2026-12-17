import { NextResponse } from "next/server";

import { callContext } from "@/modules/peer-to-peer/server/sessions";
import { getAppUser, requireUser } from "@/shared/auth/user-auth";
import { JAAS_DOMAIN, jaasConfig, jaasToken, roomNameFor } from "@/shared/video-call/jaas";
import type { CallSetup } from "@/shared/video-call/types";
import { withHttpMetrics } from "@/lib/http-metrics";

/**
 * What the browser needs to join a call: the private room for this swap and a signed pass.
 * Only the two people in the swap get one, and only while the swap is open.
 */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  // Signed in and not suspended, then the name and photo for the pass.
  const signedIn = await requireUser();
  if (signedIn instanceof NextResponse) return signedIn;
  const user = await getAppUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const config = jaasConfig();
  if (!config.ready) return NextResponse.json({ error: "Video calls aren't set up yet. Add JAAS_APP_ID to the environment." }, { status: 503 });

  const found = await callContext(decodeURIComponent((await context.params).id), user.id);
  if ("error" in found) return NextResponse.json({ error: found.error }, { status: found.status });

  const room = roomNameFor(found.roomKey);
  const setup: CallSetup = {
    session: found.session,
    domain: JAAS_DOMAIN,
    scriptUrl: `https://${JAAS_DOMAIN}/${config.appId}/external_api.js`,
    roomName: `${config.appId}/${room}`,
    jwt: jaasToken({ room, user: { id: user.id, name: user.name, avatarUrl: user.avatarUrl } }),
  };
  return NextResponse.json(setup, { headers: { "Cache-Control": "no-store" } });
}

export const GET = withHttpMetrics("GET", "/api/calls/[id]", __httpMetrics_GET);
