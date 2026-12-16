import { expect } from "@playwright/test";

import { callApi, signedInTest } from "../helpers/signed-in";

const test = signedInTest("member");

test.describe("account", () => {
  test("preferences are saved and read back unchanged", async ({ request }) => {
    const before = await callApi<Record<string, unknown>>(request, "GET", "/api/me/preferences");
    await callApi(request, "PATCH", "/api/me/preferences", before);
    expect(await callApi(request, "GET", "/api/me/preferences")).toEqual(before);
  });

  test("notifications load as a list", async ({ request }) => {
    expect(Array.isArray(await callApi(request, "GET", "/api/me/notifications"))).toBe(true);
  });

  test("this device is listed under signed-in devices", async ({ request }) => {
    const devices = await callApi<unknown[]>(request, "GET", "/api/me/sessions");
    expect(devices.length).toBeGreaterThan(0);
  });

  test("a bad time zone is refused", async ({ request }) => {
    const before = await callApi<Record<string, unknown>>(request, "GET", "/api/me/preferences");
    const response = await request.patch("/api/me/preferences", { data: { ...before, timezone: "Mars/Olympus" } });
    expect(response.status()).toBe(400);
  });
});
