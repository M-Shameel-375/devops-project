import { describe, expect, it } from "vitest";

import { initialsFor } from "@/lib/initials";
import { labelFor, listingStrength, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import { formatMinutes, planProgress } from "@/modules/peer-to-peer/lib/swap-room";
import { profileCompleteness } from "@/shared/account/completeness";
import { looksLikeId, nextUsernameChange, normalizeUsername, usernameProblem } from "@/shared/account/username";

describe("usernames", () => {
  it("treats @Ali_Khan and ali_khan as the same name", () => {
    expect(normalizeUsername("  @Ali_Khan ")).toBe("ali_khan");
  });

  it.each([
    ["ab", "at least 3"],
    ["a".repeat(31), "30 characters or fewer"],
    ["ali khan", "lowercase letters, numbers and underscores"],
    ["ali-khan", "lowercase letters, numbers and underscores"],
    ["admin", "reserved"],
    ["@Support", "reserved"],
  ])("refuses %j", (value, problem) => {
    expect(usernameProblem(value)).toContain(problem);
  });

  it.each(["ali_khan", "saad123", "abc"])("accepts %j", (value) => {
    expect(usernameProblem(value)).toBeNull();
  });

  it("allows one change a week", () => {
    const now = Date.parse("2026-11-20T12:00:00Z");
    expect(nextUsernameChange(null, now)).toBeNull();
    expect(nextUsernameChange("2026-11-10T12:00:00Z", now)).toBeNull();
    expect(nextUsernameChange("2026-11-18T12:00:00Z", now)?.toISOString()).toBe("2026-11-25T12:00:00.000Z");
  });

  it("recognises old profile links that use an id", () => {
    expect(looksLikeId("3f1c2b8a-1d2e-4f5a-9b6c-7d8e9f0a1b2c")).toBe(true);
    expect(looksLikeId("ali_khan")).toBe(false);
  });
});

describe("profile completeness", () => {
  const empty = { name: "", avatarUrl: null, headline: "", location: "", bio: "" };

  it("an empty profile is 0% and counts as thin", () => {
    expect(profileCompleteness(empty)).toMatchObject({ percent: 0, low: true });
  });

  it("a full profile is 100%", () => {
    const full = { name: "Ali Khan", avatarUrl: "a.png", headline: "Python tutor", location: "Lahore", bio: "I teach Python to beginners every week." };
    expect(profileCompleteness(full)).toMatchObject({ percent: 100, low: false, missing: [] });
  });

  it("a bio shorter than 20 characters doesn't count", () => {
    const result = profileCompleteness({ ...empty, name: "Ali", bio: "Hi there" });
    expect(result.missing.map((item) => item.key)).toContain("bio");
  });
});

describe("skill post strength", () => {
  const blank = { years: null, description: "", availability: [], exchangeSkillIds: [], openToAny: false };

  it("a teaching post with nothing filled starts at the base score with four tips", () => {
    const result = listingStrength("teach", blank);
    expect(result.score).toBe(20);
    expect(result.tips).toHaveLength(4);
  });

  it("a complete teaching post scores 100 with no tips", () => {
    const result = listingStrength("teach", { years: 3, description: "x".repeat(60), availability: ["weekends"], exchangeSkillIds: ["id"], openToAny: false });
    expect(result).toEqual({ score: 100, tips: [] });
  });

  it("learning posts don't ask for years of experience", () => {
    expect(listingStrength("learn", { ...blank, description: "x".repeat(60), availability: ["weekends"], openToAny: true })).toEqual({ score: 100, tips: [] });
  });

  it("shows readable labels, falling back to the raw value", () => {
    expect(labelFor(SKILL_LEVELS, "beginner")).not.toBe("");
    expect(labelFor(SKILL_LEVELS, "unknown-level")).toBe("unknown-level");
  });
});

describe("swap plan", () => {
  const goal = (done: boolean) => ({ id: String(Math.random()), teacher: "me" as const, title: "Goal", done, createdAt: "" });

  it("progress is the share of goals done", () => {
    expect(planProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
    expect(planProgress([goal(true), goal(false), goal(false)])).toEqual({ done: 1, total: 3, percent: 33 });
  });

  it.each([
    [30, "30m"],
    [60, "1h"],
    [90, "1h 30m"],
    [120, "2h"],
  ])("%i minutes reads as %s", (minutes, text) => {
    expect(formatMinutes(minutes)).toBe(text);
  });
});

describe("initials", () => {
  it.each([
    ["Abrar Ali", "AA"],
    ["saad", "S"],
    ["Muhammad Shameel Khan", "MS"],
  ])("%s gives %s", (name, initials) => {
    expect(initialsFor(name)).toBe(initials);
  });
});
