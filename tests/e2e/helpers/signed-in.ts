import fs from "node:fs";

import { test as base, type APIRequestContext, type Browser, type Page } from "@playwright/test";

import { account, sessionFile, type Role } from "./test-env";

/** True when this account signed in during setup. */
export const hasSession = (role: Role) => Boolean(account(role)) && fs.existsSync(sessionFile(role));

/** Tests that start signed in as the given account, and skip when it isn't set up. */
export function signedInTest(role: Role) {
  const test = base.extend({});
  test.use({ storageState: hasSession(role) ? sessionFile(role) : { cookies: [], origins: [] } });
  test.beforeEach(() => {
    test.skip(!hasSession(role), `The ${role} test account isn't set up (see tests/README.md).`);
  });
  return test;
}

/** A second signed-in browser, for tests where two people talk to each other. */
export async function openAs(browser: Browser, role: Role): Promise<{ page: Page; api: APIRequestContext; close: () => Promise<void> }> {
  const context = await browser.newContext({ storageState: sessionFile(role) });
  const page = await context.newPage();
  return { page, api: context.request, close: () => context.close() };
}

/** Calls our API and fails the test with the server's message if it refuses. */
export async function callApi<T>(api: APIRequestContext, method: "GET" | "POST" | "PATCH" | "DELETE", url: string, data?: unknown): Promise<T> {
  const response = await api.fetch(url, { method, data, headers: data ? { "Content-Type": "application/json" } : undefined });
  const body = await response.json().catch(() => null);
  if (!response.ok()) throw new Error(`${method} ${url} returned ${response.status()}: ${body?.error ?? "no message"}`);
  return body as T;
}
