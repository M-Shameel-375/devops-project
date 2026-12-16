/** Skill listing rules and labels, shared by the API routes and the UI. */

export const SKILL_TYPES = [
  { value: "teach", label: "Can teach" },
  { value: "learn", label: "Want to learn" },
] as const;

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
] as const;

export const SKILL_AVAILABILITY = [
  { value: "weekdays", label: "Weekdays" },
  { value: "weeknights", label: "Weeknights" },
  { value: "weekends", label: "Weekends" },
  { value: "flexible", label: "Flexible" },
] as const;

export const SESSION_FORMATS = [
  { value: "video", label: "Video call" },
  { value: "chat", label: "Chat" },
  { value: "either", label: "Either" },
] as const;

export type SkillType = (typeof SKILL_TYPES)[number]["value"];
export type SkillLevel = (typeof SKILL_LEVELS)[number]["value"];
export type SkillAvailability = (typeof SKILL_AVAILABILITY)[number]["value"];
export type SessionFormat = (typeof SESSION_FORMATS)[number]["value"];
export type SkillVisibility = "public" | "hidden";

export const POST_LANGUAGES = [
  { value: "english", label: "English" },
  { value: "urdu", label: "Urdu" },
] as const;

export const SESSION_LENGTHS = [
  { value: "30", label: "30 minutes" },
  { value: "45", label: "45 minutes" },
  { value: "60", label: "1 hour" },
  { value: "90", label: "1.5 hours" },
  { value: "120", label: "2 hours" },
] as const;

export type PostLanguage = (typeof POST_LANGUAGES)[number]["value"];
export const MAX_EXCHANGE_SKILLS = 8;

export interface SkillName {
  skillId: string;
  name: string;
  category: string;
}

export const MAX_LISTINGS_PER_USER = 30;
export const MAX_DESCRIPTION_LENGTH = 600;
const GOOD_DESCRIPTION_LENGTH = 60;

export interface SkillDetails {
  level: SkillLevel;
  years: number | null;
  description: string;
  availability: SkillAvailability[];
  format: SessionFormat;
  visibility: SkillVisibility;
  /** Offer: what you want to learn in return. Request: what you can teach in return. */
  exchangeSkillIds: string[];
  /** Offers only: happy to learn anything in return. */
  openToAny: boolean;
  languages: PostLanguage[];
  sessionMinutes: number;
}

export interface SkillListing extends SkillDetails {
  id: string;
  type: SkillType;
  skillId: string;
  skillName: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  exchange: SkillName[];
  /** "removed" means an admin took it down. It stays hidden until they restore it. */
  moderation: { status: "active" | "removed"; reason: string | null };
  stats: {
    views: number;
    requests: number;
    sessions: number;
    /** Other people with a visible listing in the opposite direction. */
    demand: number;
  };
}

export interface SkillCatalog {
  categories: { id: string; name: string }[];
  skills: { id: string; name: string; category: string }[];
}

export function labelFor<T extends { value: string; label: string }>(options: readonly T[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

/** Scores how ready a listing is for matching, and says what would improve it. */
export function listingStrength(type: SkillType, details: Pick<SkillDetails, "years" | "description" | "availability" | "exchangeSkillIds" | "openToAny">) {
  const teaching = type === "teach";
  const checks = [
    {
      done: details.exchangeSkillIds.length > 0 || details.openToAny,
      points: 20,
      tip: teaching ? "Say what you'd like to learn in return." : "Say what you can teach in return.",
    },
    {
      done: details.description.trim().length >= GOOD_DESCRIPTION_LENGTH,
      points: 30,
      tip: teaching ? "Describe what you can teach and how you'd teach it." : "Describe what you want to achieve with this skill.",
    },
    { done: details.availability.length > 0, points: 20, tip: "Choose when you're usually free." },
    ...(teaching ? [{ done: details.years !== null, points: 10, tip: "Add your years of experience." }] : []),
  ];
  const base = 100 - checks.reduce((sum, check) => sum + check.points, 0);

  return {
    score: base + checks.filter((check) => check.done).reduce((sum, check) => sum + check.points, 0),
    tips: checks.filter((check) => !check.done).map((check) => check.tip),
  };
}
