import { createHmac, createSign } from "node:crypto";

/**
 * Jitsi as a Service (8x8 JaaS). Server only: the private key never reaches the browser.
 *
 * Environment variables:
 * - JAAS_APP_ID       "vpaas-magic-cookie-..." from the JaaS dashboard
 * - JAAS_KEY_ID       the API key id, "vpaas-magic-cookie-.../abc123"
 * - JAAS_PRIVATE_KEY  that key's private key, with its BEGIN and END lines
 *                     (on one line with \n between lines is fine too)
 */

export const JAAS_DOMAIN = "8x8.vc";
const TOKEN_LIFETIME_S = 3 * 60 * 60;

export function jaasConfig() {
  const appId = process.env.JAAS_APP_ID?.trim() ?? "";
  const rawKeyId = process.env.JAAS_KEY_ID?.trim() ?? "";
  // JaaS key ids are "<app id>/<key>". If only the key part was pasted, the app id is added.
  const keyId = rawKeyId && !rawKeyId.includes("/") && appId ? `${appId}/${rawKeyId}` : rawKeyId;
  const privateKey = (process.env.JAAS_PRIVATE_KEY ?? "").replace(/\\n/g, "\n").trim();
  return { appId, keyId, privateKey, ready: Boolean(appId), signs: Boolean(appId && keyId && privateKey) };
}

/**
 * A private room name for a swap. It's derived from a server secret, so nobody can
 * guess the room of someone else's swap from its id.
 */
export function roomNameFor(key: string) {
  const { privateKey } = jaasConfig();
  const secret = privateKey || process.env.SUPABASE_SERVICE_ROLE_KEY || "skill-verse";
  return `skillverse${createHmac("sha256", secret).update(key).digest("hex").slice(0, 24)}`;
}

const base64url = (value: string | Buffer) => Buffer.from(value).toString("base64url");

/**
 * A signed pass for one person to join one room, valid for a few hours.
 * Premium features (recording, live streaming, transcription) stay off.
 */
export function jaasToken({ room, user }: { room: string; user: { id: string; name: string; avatarUrl: string | null } }) {
  const { appId, keyId, privateKey, signs } = jaasConfig();
  if (!signs) return null;

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT", kid: keyId };
  const payload = {
    aud: "jitsi",
    iss: "chat",
    sub: appId,
    room,
    iat: now,
    nbf: now - 10,
    exp: now + TOKEN_LIFETIME_S,
    context: {
      user: { id: user.id, name: user.name, avatar: user.avatarUrl ?? "", email: "", moderator: true, "hidden-from-recorder": false },
      features: { livestreaming: false, recording: false, transcription: false, "outbound-call": false, "sip-outbound-call": false, "file-upload": false, "list-visitors": false, flip: false },
    },
  };

  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  try {
    const signature = createSign("RSA-SHA256").update(unsigned).sign(privateKey);
    return `${unsigned}.${base64url(signature)}`;
  } catch (error) {
    console.error("The JaaS private key couldn't sign a call pass. Check JAAS_PRIVATE_KEY.", error instanceof Error ? error.message : error);
    return null;
  }
}
