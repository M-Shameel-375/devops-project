/** Username rules, shared by the forms, the API and (as a check) the database. */

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
export const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
/** A username can be changed once in this many days. */
export const USERNAME_CHANGE_DAYS = 7;

const RESERVED = new Set(["admin", "administrator", "root", "support", "help", "skillverse", "skill_verse", "system", "moderator", "staff", "api", "settings", "account", "me", "null", "undefined"]);

/** Lowercases and drops a leading @, so "@Ali_Khan" and "ali_khan" are the same name. */
export function normalizeUsername(value: string) {
  return value.trim().replace(/^@+/, "").toLowerCase();
}

/** Why a username can't be used, or null when it's fine. */
export function usernameProblem(value: string) {
  const name = normalizeUsername(value);
  if (name.length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters.`;
  if (name.length > USERNAME_MAX) return `Use ${USERNAME_MAX} characters or fewer.`;
  if (!USERNAME_PATTERN.test(name)) return "Use lowercase letters, numbers and underscores only.";
  if (RESERVED.has(name)) return "That username is reserved.";
  return null;
}

/** When the next change is allowed, or null when it's allowed now. */
export function nextUsernameChange(lastChange: string | null, now = Date.now()) {
  if (!lastChange) return null;
  const next = Date.parse(lastChange) + USERNAME_CHANGE_DAYS * 86_400_000;
  return next > now ? new Date(next) : null;
}

/** True for a profile id, which old links still use. */
export const looksLikeId = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
