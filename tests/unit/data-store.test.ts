import { beforeEach, describe, expect, it, vi } from "vitest";

/** A small in-memory sessionStorage, so the store can be tested outside a browser. */
function fakeStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

async function freshStore() {
  vi.resetModules();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("sessionStorage", fakeStorage());
  return import("@/lib/api/data-store");
}

describe("the page data store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("remembers data by key and tells listeners", async () => {
    const store = await freshStore();
    const listener = vi.fn();
    store.subscribe("/api/swaps", listener);
    store.writeData("/api/swaps", { received: [] });
    expect(store.readData("/api/swaps")).toEqual({ received: [] });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("two loads of the same page share one request", async () => {
    const store = await freshStore();
    const load = vi.fn().mockResolvedValue([1, 2]);
    await Promise.all([store.loadData("/api/me/skills", load), store.loadData("/api/me/skills", load)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(store.readData("/api/me/skills")).toEqual([1, 2]);
  });

  it("doesn't preload data that was loaded a moment ago", async () => {
    const store = await freshStore();
    store.writeData("/api/sessions", { sessions: [] });
    const load = vi.fn().mockResolvedValue({});
    store.prefetchData("/api/sessions", load);
    expect(load).not.toHaveBeenCalled();
    vi.advanceTimersByTime(store.FRESH_MS + 1);
    store.prefetchData("/api/sessions", load);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("saves member data for the tab, and restores it for the same account only", async () => {
    let store = await freshStore();
    const storage = globalThis.sessionStorage;
    store.setDataOwner("user-a");
    store.writeData("/api/swaps", { mine: true });
    store.writeData("/api/admin/users", { secret: true });
    vi.advanceTimersByTime(1000);

    // Reload: the same account sees its data straight away.
    vi.resetModules();
    store = await import("@/lib/api/data-store");
    store.setDataOwner("user-a");
    expect(store.readData("/api/swaps")).toEqual({ mine: true });
    // Admin data is never saved to the tab.
    expect(store.readData("/api/admin/users")).toBeUndefined();

    // Another account signing in on this tab never sees it.
    vi.resetModules();
    store = await import("@/lib/api/data-store");
    store.setDataOwner("user-b");
    expect(store.readData("/api/swaps")).toBeUndefined();
    expect(storage.getItem("sv-data")).toBeNull();
  });

  it("forgets data by prefix and clears everything on sign out", async () => {
    const store = await freshStore();
    store.writeData("/api/me/skills", [1]);
    store.writeData("/api/me/skills?archived=1", [2]);
    store.writeData("/api/swaps", {});
    store.forgetCached("/api/me/skills");
    expect(store.readData("/api/me/skills")).toBeUndefined();
    expect(store.readData("/api/swaps")).toEqual({});
    store.clearData();
    expect(store.readData("/api/swaps")).toBeUndefined();
  });
});
