import { expect, test } from "@playwright/test";

/** Every member API must refuse visitors who aren't signed in. */
const MEMBER_APIS = [
  "/api/me/overview",
  "/api/me/notifications",
  "/api/me/preferences",
  "/api/me/portfolio",
  "/api/me/sessions",
  "/api/me/support",
  "/api/me/skills",
  "/api/me/skills/catalog",
  "/api/explore?type=all",
  "/api/matches",
  "/api/swaps",
  "/api/sessions",
  "/api/chat",
];

/** Admin APIs must refuse visitors, and members too (see the admin tests). */
const ADMIN_APIS = ["/api/admin/overview", "/api/admin/users", "/api/admin/audit", "/api/admin/reports", "/api/admin/chats", "/api/admin/ai"];

test.describe("APIs refuse visitors", () => {
  for (const path of [...MEMBER_APIS, ...ADMIN_APIS]) {
    test(`GET ${path}`, async ({ request }) => {
      const response = await request.get(path);
      expect([401, 403]).toContain(response.status());
    });
  }

  test("changes are refused too", async ({ request }) => {
    const attempts = [
      request.post("/api/swaps", { data: {} }),
      request.post("/api/me/skills", { data: {} }),
      request.post("/api/reports", { data: {} }),
      request.patch("/api/admin/ai", { data: {} }),
    ];
    for (const response of await Promise.all(attempts)) expect([401, 403]).toContain(response.status());
  });
});

test.describe("security headers", () => {
  test("every page sends the protective headers", async ({ request }) => {
    const response = await request.get("/login");
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBeTruthy();
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});

test("the session reminder job refuses callers without the secret", async ({ request }) => {
  expect((await request.get("/api/cron/session-reminders")).status()).toBe(401);
  expect((await request.get("/api/cron/session-reminders", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
});
