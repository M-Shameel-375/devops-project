
import type { SkillListing } from "@/modules/peer-to-peer/lib/skills";

export interface Overview {
  checklist: {
    emailVerified: boolean;
    hasPhoto: boolean;
    hasAbout: boolean;
    hasTeachSkill: boolean;
    hasLearnSkill: boolean;
    hasAvailability: boolean;
  };
  totals: {
    teaching: number;
    learning: number;
    demand: number;
    pendingRequests: number;
    sentRequests: number;
    activeSwaps: number;
    upcomingSessions: number;
    completedSessions: number;
    trust: number;
    rating: number;
    reviews: number;
    goalsDone: number;
    goalsTotal: number;
    taughtMinutes: number;
    learnedMinutes: number;
  };
  weeks: { start: string; sessions: number; messages: number }[];
  upcoming: { id: string; topic: string; startsAt: string; minutes: number; youTeach: boolean; partner: string }[];
  listings: SkillListing[];
}

export const EASE = [0.22, 1, 0.36, 1] as const;

export const firstName = (name: string) => name.split(/\s+/)[0];

export const hours = (minutes: number) => (minutes < 60 ? `${minutes}m` : `${Math.round((minutes / 60) * 10) / 10}h`);

export const shortDate = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(value));

export const sessionWhen = (value: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

export function setupSteps(checklist: Overview["checklist"]) {
  return [
    { done: checklist.hasTeachSkill, title: "List a skill you can teach", href: "/skills/new", action: "Create post" },
    { done: checklist.hasLearnSkill, title: "Say what you want to learn back", href: "/skills", action: "Open posts" },
    { done: checklist.hasAvailability, title: "Say when you're free", href: "/skills", action: "Open skills" },
    { done: checklist.hasAbout, title: "Introduce yourself", href: "/account/profile", action: "Edit profile" },
    { done: checklist.hasPhoto, title: "Add a profile picture", href: "/account/profile", action: "Add photo" },
    { done: checklist.emailVerified, title: "Verify your email", href: "/account/security", action: "Check" },
  ];
}
