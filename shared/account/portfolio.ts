import * as z from "zod";

/** A member's portfolio: a banner, links to their work, projects, and an optional public page. */

export interface ProfileLink {
  label: string;
  url: string;
}

/** What a portfolio entry is. Each kind gets its own section on the public page. */
export const PORTFOLIO_KINDS = [
  { value: "project", label: "Project", section: "Projects" },
  { value: "work", label: "Work or internship", section: "Experience" },
  { value: "certificate", label: "Certificate or course", section: "Certificates" },
  { value: "award", label: "Award or achievement", section: "Achievements" },
  { value: "talk", label: "Talk, article or video", section: "Talks and writing" },
] as const;

export type PortfolioKind = (typeof PORTFOLIO_KINDS)[number]["value"];

export interface PortfolioItem {
  id: string;
  kind: PortfolioKind;
  title: string;
  url: string;
  description: string;
  /** When it happened, as the member writes it: "2025", "2024 – now". */
  year: string;
  /** Skills or tools used, shown as small chips. */
  tags: string[];
}

export const MAX_TAGS = 6;

export interface PortfolioData {
  bannerUrl: string | null;
  links: ProfileLink[];
  portfolio: PortfolioItem[];
  /** Anyone with the link can view the public page, even without an account. */
  portfolioPublic: boolean;
  username: string;
}

export const MAX_LINKS = 8;
export const MAX_PROJECTS = 12;

const webUrl = z
  .string()
  .trim()
  .max(300, "That link is too long.")
  .url("Use a full link, like https://github.com/you.")
  .refine((value) => /^https?:\/\//i.test(value), "Links must start with http:// or https://.");

export const portfolioSchema = z.object({
  links: z.array(z.object({ label: z.string().trim().max(40), url: webUrl })).max(MAX_LINKS, `Up to ${MAX_LINKS} links.`),
  portfolio: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        title: z.string().trim().min(1, "Give each project a title.").max(80),
        url: z.union([webUrl, z.literal("")]),
        description: z.string().trim().max(400),
        kind: z.enum(PORTFOLIO_KINDS.map((kind) => kind.value) as [PortfolioKind, ...PortfolioKind[]]).default("project"),
        year: z.string().trim().max(20).default(""),
        tags: z.array(z.string().trim().min(1).max(24)).max(MAX_TAGS, `Up to ${MAX_TAGS} tags per entry.`).default([]),
      }),
    )
    .max(MAX_PROJECTS, `Up to ${MAX_PROJECTS} projects.`),
  portfolioPublic: z.boolean(),
});

export type PortfolioInput = z.infer<typeof portfolioSchema>;

/** Adds https:// when someone types "github.com/you". */
export function normalizeUrl(value: string) {
  const url = value.trim();
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export type LinkKind = "github" | "linkedin" | "behance" | "dribbble" | "youtube" | "x" | "medium" | "stackoverflow" | "figma" | "website";

/** Which site a link points to, for its icon and default label. */
export function linkKind(url: string): LinkKind {
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  if (host.endsWith("github.com")) return "github";
  if (host.endsWith("linkedin.com")) return "linkedin";
  if (host.endsWith("behance.net")) return "behance";
  if (host.endsWith("dribbble.com")) return "dribbble";
  if (host.endsWith("youtube.com") || host === "youtu.be") return "youtube";
  if (host === "x.com" || host.endsWith("twitter.com")) return "x";
  if (host.endsWith("medium.com")) return "medium";
  if (host.endsWith("stackoverflow.com")) return "stackoverflow";
  if (host.endsWith("figma.com")) return "figma";
  return "website";
}

export const LINK_LABELS: Record<LinkKind, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  behance: "Behance",
  dribbble: "Dribbble",
  youtube: "YouTube",
  x: "X",
  medium: "Medium",
  stackoverflow: "Stack Overflow",
  figma: "Figma",
  website: "Website",
};

/** Keeps only well-formed entries from the database. */
export function readLinks(value: unknown): ProfileLink[] {
  return Array.isArray(value) ? value.filter((item): item is ProfileLink => typeof item?.url === "string" && typeof item?.label === "string").slice(0, MAX_LINKS) : [];
}

export function readPortfolio(value: unknown): PortfolioItem[] {
  return Array.isArray(value)
    ? value
        .filter((item): item is PortfolioItem => typeof item?.title === "string")
        .map((item) => ({
          id: String(item.id ?? item.title),
          kind: PORTFOLIO_KINDS.some((kind) => kind.value === item.kind) ? item.kind : "project",
          title: item.title,
          url: typeof item.url === "string" ? item.url : "",
          description: typeof item.description === "string" ? item.description : "",
          year: typeof item.year === "string" ? item.year : "",
          tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === "string").slice(0, MAX_TAGS) : [],
        }))
        .slice(0, MAX_PROJECTS)
    : [];
}

/** A banner must be a file in this person's own folder of our profile storage. */
export function isOwnBannerUrl(url: string, userId: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return Boolean(base) && url.startsWith(`${base}/storage/v1/object/public/profile-media/${userId}/`);
}
