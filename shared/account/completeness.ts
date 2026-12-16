/** How complete a profile looks to other members. */

export interface ProfileFields {
  name: string;
  avatarUrl: string | null;
  headline: string;
  location: string;
  bio: string;
}

const CHECKS: { key: string; label: string; done: (profile: ProfileFields) => boolean }[] = [
  { key: "name", label: "Your name", done: (profile) => profile.name.trim().length >= 2 },
  { key: "photo", label: "A profile photo", done: (profile) => Boolean(profile.avatarUrl) },
  { key: "headline", label: "A headline", done: (profile) => profile.headline.trim().length > 0 },
  { key: "bio", label: "A short bio", done: (profile) => profile.bio.trim().length >= 20 },
  { key: "location", label: "Your city", done: (profile) => profile.location.trim().length > 0 },
];

/** Below this share the profile counts as thin, and the app nudges you to finish it. */
export const LOW_COMPLETENESS = 0.6;

export function profileCompleteness(profile: ProfileFields) {
  const items = CHECKS.map((check) => ({ key: check.key, label: check.label, done: check.done(profile) }));
  const share = items.filter((item) => item.done).length / items.length;
  return { items, percent: Math.round(share * 100), low: share < LOW_COMPLETENESS, missing: items.filter((item) => !item.done) };
}
