import { afterEach, describe, expect, it, vi } from "vitest";

import { allowInMemory } from "@/shared/auth/rate-limit";

describe("quick rate limit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows up to the limit, then refuses", () => {
    const key = `test-${Math.random()}`;
    expect([1, 2, 3].map(() => allowInMemory(key, 3, 60))).toEqual([true, true, true]);
    expect(allowInMemory(key, 3, 60)).toBe(false);
  });

  it("allows again once the window has passed", () => {
    vi.useFakeTimers();
    const key = `test-${Math.random()}`;
    allowInMemory(key, 1, 60);
    expect(allowInMemory(key, 1, 60)).toBe(false);
    vi.advanceTimersByTime(61_000);
    expect(allowInMemory(key, 1, 60)).toBe(true);
  });

  it("counts each person separately", () => {
    allowInMemory("person-a", 1, 60);
    expect(allowInMemory("person-b", 1, 60)).toBe(true);
  });
});
